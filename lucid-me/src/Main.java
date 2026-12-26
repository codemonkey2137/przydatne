import javax.microedition.midlet.MIDlet;
import javax.microedition.lcdui.Display;

public final class Main extends MIDlet {
    private Desktop desktop;
    public void startApp() {
        if (desktop == null) desktop = new Desktop(this);
        Display.getDisplay(this).setCurrent(desktop);
        desktop.resume();
    }
    public void pauseApp() { if (desktop != null) desktop.pause(); }
    public void destroyApp(boolean unconditional) { if (desktop != null) desktop.pause(); }
    void powerOff() { destroyApp(true); notifyDestroyed(); }
}
