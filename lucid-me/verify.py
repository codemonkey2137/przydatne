import sys,zipfile,struct,pathlib
jar,jad=map(pathlib.Path,sys.argv[1:3])
with zipfile.ZipFile(jar) as z:
    assert z.testzip() is None
    required=['Main','Desktop','Theme','Window','App','TerminalApp','FilesApp','EditorApp','CalcApp','AboutApp','Boot','Cursor','ClockApp','BrowserApp','MineApp','Vfs','TextInput','Preferences','SettingsApp','HelpApp','DiagnosticsApp']
    for name in required:
        b=z.read(name+'.class')
        magic,minor,major=struct.unpack('>IHH',b[:8])
        assert magic==0xcafebabe and major<=47,(name,minor,major)
        assert b'StackMap' in b or name=='App',name+' missing CLDC StackMap'
    assert not any(n.startswith('javax/') for n in z.namelist())
    assert b'MIDlet-1: Lucid ME,,Main' in z.read('META-INF/MANIFEST.MF')
assert jar.stat().st_size<65536
assert 'MIDlet-Jar-Size: '+str(jar.stat().st_size) in jad.read_text()
print('PASS: classes, CLDC version, StackMap presence, JAD size, ZIP integrity')
