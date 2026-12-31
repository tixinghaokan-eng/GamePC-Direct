package io.github.tixinghaokan_eng.gamepc;

import java.util.Locale;

/** Accept one HTTPS origin. Keep URI parsing and WebView on the same authority. */
final class Server {
    private Server() {}
    static String parse(String input) {
        if (input == null) return null;
        String host = input.trim().toLowerCase(Locale.ROOT);
        if (host.startsWith("https://")) host = host.substring(8);
        if (host.endsWith("/")) host = host.substring(0, host.length() - 1);
        if (host.length() > 253 || !host.contains(".")) return null;
        String[] parts = host.split("[.]", -1);
        for (String part : parts) {
            if (!part.matches("[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?")) return null;
        }
        if (parts[parts.length-1].matches("[0-9]+")) {
            if (parts.length != 4) return null;
            for (String part : parts) {
                if (!part.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(part)>255) return null;
            }
        } else if (!parts[parts.length-1].matches("[a-z][a-z0-9-]*")) return null;
        return "https://" + host + "/";
    }
}
