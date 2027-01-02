#!/usr/bin/env python3
"""Chronolej local-only native FFmpeg bridge. Python standard library only."""
import argparse, atexit, hmac, http.server, json, mimetypes, os, re, secrets, shutil, subprocess, threading, time
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT=Path(__file__).resolve().parent
PORT=8765
TOKEN=secrets.token_urlsafe(32)
OUTPUT=Path.home()/"chronolej-films"
LOCK=threading.RLock()
JOB=None
FILES={"index.html","renderer.js","export.js","h26x.js","h26x-worker.js","native.js"}
MAX_MUSIC=32*1024*1024

def require(condition,message):
    if not condition: raise ValueError(message)

def int_field(data,key,lo,hi):
    value=data.get(key)
    require(type(value) is int and lo<=value<=hi,"Nieprawidłowe pole "+key)
    return value

def encoders():
    r=subprocess.run(["ffmpeg","-hide_banner","-encoders"],capture_output=True,text=True,timeout=20,check=True)
    return [x for x in ("libx264","libx265") if re.search(r"\b"+x+r"\b",r.stdout)]

def probe(path):
    r=subprocess.run(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=nb_read_packets","-count_packets","-of","json",str(path)],capture_output=True,text=True,timeout=120,check=True)
    return int(json.loads(r.stdout)["streams"][0]["nb_read_packets"])

class Job:
    def __init__(self,data):
        self.w=int_field(data,"width",2,4096); self.h=int_field(data,"height",2,4096)
        require(not self.w%2 and not self.h%2 and self.w*self.h<=16000000,"Nieobsługiwane wymiary")
        self.fps=int_field(data,"fps",1,60); require(self.fps in (30,60),"Nieobsługiwany FPS")
        self.seconds=int_field(data,"seconds",1,7200)
        self.total=self.fps*self.seconds
        self.bitrate=int_field(data,"bitrate",1000000,120000000)
        self.codec=data.get("codec"); require(self.codec in ("x264","x265"),"Nieobsługiwany kodek")
        self.preset=data.get("preset"); require(self.preset in ("ultrafast","veryfast","fast","medium","slow"),"Nieobsługiwany preset")
        self.threads=int_field(data,"threads",1,8)
        self.music_size=int_field(data,"musicSize",0,MAX_MUSIC)
        self.volume=int_field(data,"volume",0,100)
        self.id=secrets.token_hex(12); self.count=0; self.encoded=0; self.proc=None
        self.state="ready"; self.message=""; self.last=time.monotonic(); self.log=None
        self.name="chronolej-"+time.strftime("%Y%m%d-%H%M%S")+"-"+self.id[:6]+".mp4"
        self.path=OUTPUT/self.name; self.music=OUTPUT/(self.id+".audio"); self.logpath=OUTPUT/(self.id+".log")
        require(shutil.disk_usage(OUTPUT).free>min(self.seconds*(self.bitrate+128000)//8,256*1024*1024)+32*1024*1024,"Za mało wolnego miejsca")
    def start(self):
        if self.proc is not None: return
        require(not self.music_size or self.music.is_file(),"Nie przesłano muzyki")
        cmd=["ffmpeg","-hide_banner","-loglevel","warning","-nostdin","-y","-f","rawvideo","-pixel_format","rgba","-video_size",f"{self.w}x{self.h}","-framerate",str(self.fps),"-i","pipe:0"]
        if self.music_size: cmd+=["-stream_loop","-1","-i",str(self.music)]
        cmd+=["-map","0:v:0","-vf","vflip,format=yuv420p","-c:v","lib"+self.codec,"-preset",self.preset,"-threads",str(self.threads),"-b:v",str(self.bitrate),"-maxrate",str(self.bitrate),"-bufsize",str(self.bitrate*2),"-g",str(self.fps*2),"-bf","0","-pix_fmt","yuv420p"]
        if self.codec=="x265": cmd+=["-tag:v","hvc1","-x265-params",f"pools={self.threads}:frame-threads=1:log-level=error"]
        if self.music_size: cmd+=["-map","1:a:0","-af",f"volume={self.volume/100}","-c:a","aac","-b:a","128k","-shortest"]
        else: cmd+=["-an"]
        cmd+=["-t",str(self.seconds),"-movflags","+frag_keyframe+empty_moov+default_base_moof","-progress",str(self.logpath),"-stats_period","1",str(self.path)]
        self.log=open(str(self.logpath)+".err","wb")
        self.proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=self.log,bufsize=0)
        self.state="running"
    def progress(self):
        try:
            with self.logpath.open("rb") as f:
                f.seek(max(0,self.logpath.stat().st_size-8192)); s=f.read().decode("utf-8","replace")
            matches=re.findall(r"(?m)^frame=(\d+)",s)
            if matches: self.encoded=int(matches[-1])
        except OSError: pass
        return {"id":self.id,"state":self.state,"frames":self.count,"encoded":self.encoded,"total":self.total,"message":self.message,"file":str(self.path),"download":"/download/"+self.name if self.path.is_file() and self.state in ("complete","partial","error") else None,"bytes":self.path.stat().st_size if self.path.is_file() else 0}
    def finish(self):
        if self.state in ("complete","partial","error"): return self.progress()
        if self.proc is None:
            self.state="error"; self.message="Brak klatek"; self.music.unlink(missing_ok=True); return self.progress()
        self.state="finishing"
        try:
            try: self.proc.stdin.close()
            except (OSError,ValueError): pass
            try: code=self.proc.wait(timeout=180)
            except subprocess.TimeoutExpired:
                self.proc.terminate()
                try: code=self.proc.wait(timeout=10)
                except subprocess.TimeoutExpired: self.proc.kill(); code=self.proc.wait()
            if self.log: self.log.close()
            self.encoded=probe(self.path) if self.path.exists() else 0
            self.state="complete" if code==0 and self.encoded==self.total and self.count==self.total else "partial" if self.encoded>0 else "error"
            self.message=f"Zapisano {self.encoded}/{self.total} klatek; FFmpeg: {code}"
        except Exception as e:
            self.state="error"; self.message=str(e)
        finally:
            self.music.unlink(missing_ok=True)
        return self.progress()
    def frame(self,body,index):
        require(self.state in ("ready","running"),"Eksport zakończony")
        require(index==self.count and index<self.total,"Nieprawidłowy numer klatki")
        require(len(body)==self.w*self.h*4,"Niepełna klatka RGBA")
        self.start()
        require(self.proc.poll() is None,"FFmpeg zakończył proces; sprawdź log")
        try:
            view=memoryview(body)
            while view:
                n=self.proc.stdin.write(view)
                if not n: raise OSError("Zamknięty strumień FFmpeg")
                view=view[n:]
        except (BrokenPipeError,OSError) as e:
            self.message=str(e); self.finish(); raise ValueError("FFmpeg przerwał zapis. "+self.message) from e
        self.count+=1; self.last=time.monotonic()
        return self.progress()

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def setup(self):
        super().setup(); self.connection.settimeout(180)
    def log_message(self,fmt,*args):
        if not self.path.startswith("/api/frame"): super().log_message(fmt,*args)
    def host_ok(self):
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}",f"localhost:{PORT}")
    def send_json(self,obj,status=200):
        b=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status); self.send_header("Content-Type","application/json; charset=utf-8"); self.send_header("Content-Length",str(len(b))); self.send_header("Cache-Control","no-store"); self.end_headers(); self.wfile.write(b)
    def body(self,limit):
        require(not self.headers.get("Transfer-Encoding"),"Transfer-Encoding niedozwolony")
        n=int(self.headers.get("Content-Length","0")); require(0<=n<=limit,"Nieprawidłowy rozmiar danych")
        b=self.rfile.read(n); require(len(b)==n,"Niepełne żądanie"); return b
    def auth(self):
        require(self.host_ok(),"Nieprawidłowy host")
        require(self.headers.get("Origin") in (f"http://127.0.0.1:{PORT}",f"http://localhost:{PORT}"),"Nieprawidłowe źródło")
        require(hmac.compare_digest(self.headers.get("X-Chronolej-Token",""),TOKEN),"Nieprawidłowy token")
    def file(self,path,download=False):
        if not path.is_file(): self.send_error(404); return
        self.send_response(200); self.send_header("Content-Type",mimetypes.guess_type(path.name)[0] or "application/octet-stream"); self.send_header("Content-Length",str(path.stat().st_size)); self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        if download: self.send_header("Content-Disposition",f'attachment; filename="{path.name}"')
        self.end_headers()
        with path.open("rb") as f: shutil.copyfileobj(f,self.wfile,1024*1024)
    def do_GET(self):
        if not self.host_ok(): self.send_error(403); return
        p=urlsplit(self.path).path
        if p=="/api/info":
            self.send_json({"token":TOKEN,"encoders":AVAILABLE,"threads":min(8,max(1,os.cpu_count() or 2)),"output":str(OUTPUT)}); return
        if p=="/": p="/index.html"
        if p[1:] in FILES: self.file(ROOT/p[1:]); return
        if re.fullmatch(r"/download/chronolej-[0-9-]+-[a-f0-9]{6}\.mp4",p):
            self.file(OUTPUT/p.rsplit("/",1)[1],True); return
        self.send_error(404)
    def do_POST(self):
        global JOB
        try:
            self.auth()
            u=urlsplit(self.path); q=parse_qs(u.query)
            if u.path=="/api/start":
                data=json.loads(self.body(8192))
                with LOCK:
                    require(JOB is None or JOB.state in ("complete","partial","error"),"Eksport już trwa; zakończ poprzedni w Termuksie")
                    require("lib"+str(data.get("codec")) in AVAILABLE,"Brak wybranego enkodera")
                    JOB=Job(data); result=JOB.progress()
            else:
                with LOCK:
                    require(JOB is not None and q.get("id",[""])[0]==JOB.id,"Nieznany eksport")
                    j=JOB
                    if u.path=="/api/music":
                        require(j.state=="ready" and j.music_size>0,"Nie oczekiwano muzyki")
                        b=self.body(MAX_MUSIC); require(len(b)==j.music_size,"Niepełna muzyka")
                        j.music.write_bytes(b); result=j.progress()
                    elif u.path=="/api/frame":
                        result=j.frame(self.body(j.w*j.h*4),int(q.get("i",["-1"])[0]))
                    elif u.path=="/api/finish":
                        self.body(0); result=j.finish()
                    elif u.path=="/api/status":
                        self.body(0); result=j.progress()
                    else: raise ValueError("Nieznana operacja")
            self.send_json(result)
        except (BrokenPipeError,ConnectionResetError): pass
        except Exception as e:
            try: self.close_connection=True; self.send_json({"error":str(e)},400)
            except OSError: pass

def cleanup():
    if JOB:
        try: JOB.finish()
        except Exception: pass

def idle_watchdog():
    while True:
        time.sleep(10)
        if LOCK.acquire(blocking=False):
            try:
                if JOB and JOB.state in ("ready","running") and time.monotonic()-JOB.last>900:
                    print("15 minut bez klatek — zamykam częściowy film",flush=True); JOB.finish()
            finally: LOCK.release()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8765)
    parser.add_argument("--output",type=Path,default=OUTPUT)
    args=parser.parse_args(); PORT=args.port; OUTPUT=args.output.expanduser().resolve(); OUTPUT.mkdir(parents=True,exist_ok=True)
    AVAILABLE=encoders(); require(bool(AVAILABLE),"Nie wykryto libx264/libx265")
    atexit.register(cleanup)
    threading.Thread(target=idle_watchdog,daemon=True).start()
    server=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),Handler)
    print(f"Chronolej Native: http://127.0.0.1:{PORT}/\nFilmy: {OUTPUT}\nEnkodery: {', '.join(AVAILABLE)}\nCtrl+C kończy serwer.",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close(); cleanup()
