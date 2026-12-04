"""The page is written as body content (as the web preview expects). Inside the APK it needs a full
HTML document, or the WebView falls back to quirks mode: add doctype, charset and viewport."""
import sys
src, dst = sys.argv[1], sys.argv[2]
body = open(src, encoding="utf-8").read()
head = ('<!doctype html>\n<html lang="ja"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">'
        '<style>html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style></head><body>\n')
open(dst, "w", encoding="utf-8").write(head + body + "\n</body></html>\n")
