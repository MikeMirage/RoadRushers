package dev.pocketracingleague.offline;

import java.io.ByteArrayInputStream;
import java.util.Arrays;

/** JVM contract checks only; these do not exercise an Android WebView. */
public final class HostChecks {
    static int checks;
    static void check(boolean condition) {
        if (!condition) throw new AssertionError("Host check " + (checks + 1));
        checks++;
    }
    public static void main(String[] args) throws Exception {
        String origin = "https://appassets.androidplatform.net";
        check("index.html".equals(MainActivity.assetPath(origin + "/")));
        check("assets/main.js".equals(MainActivity.assetPath(origin + "/assets/main.js?v=1")));
        for (String url : new String[]{"http://appassets.androidplatform.net/index.html",
                "https://example.com/index.html", origin + "/../secret", origin + "/%2e%2e/secret",
                origin + "/%5csecret", origin + "/%00secret", "file:///index.html",
                "https://user@appassets.androidplatform.net/index.html", origin + ":443/index.html"})
            check(MainActivity.assetPath(url) == null);
        check(Arrays.equals(MainActivity.range(null, 100), new long[]{0, 99}));
        check(Arrays.equals(MainActivity.range("bytes=10-19", 100), new long[]{10, 19}));
        check(Arrays.equals(MainActivity.range("bytes=90-", 100), new long[]{90, 99}));
        check(Arrays.equals(MainActivity.range("bytes=-10", 100), new long[]{90, 99}));
        check(Arrays.equals(MainActivity.range("bytes=95-999", 100), new long[]{95, 99}));
        for (String header : new String[]{"bytes=100-", "bytes=20-10", "bytes=-0", "bytes=-",
                "bytes=0-1,3-4", "items=0-1", "bytes=999999999999999999999999-"})
            check(MainActivity.range(header, 100) == null);
        MainActivity.LimitedStream stream = new MainActivity.LimitedStream(
            new ByteArrayInputStream(new byte[]{1,2,3,4,5}), 3);
        check(stream.read() == 1);
        check(stream.skip(100) == 2);
        check(stream.read() == -1);
        check(stream.read(new byte[1], 0, 0) == 0);
        stream.close();
        System.out.println("PASS " + checks + " host contract checks; Android execution pending");
    }
}
