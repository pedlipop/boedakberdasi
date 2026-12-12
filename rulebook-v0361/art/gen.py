# usage: gen.py MODEL OUT.png "PROMPT" ASPECT [ref1.png ref2.png ...]
import os,sys,json,base64,urllib.request
model, out, prompt, aspect = sys.argv[1:5]; refs=sys.argv[5:]
parts=[{"inlineData":{"mimeType":"image/png","data":base64.b64encode(open(r,"rb").read()).decode()}} for r in refs]+[{"text":prompt}]
body={"contents":[{"parts":parts}],"generationConfig":{"responseModalities":["IMAGE"],"imageConfig":{"aspectRatio":aspect,"imageSize":"2K"}}}
req=urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",data=json.dumps(body).encode(),headers={"Content-Type":"application/json","x-goog-api-key":os.environ["GEMINI_API_KEY"]})
try: d=json.load(urllib.request.urlopen(req,timeout=400))
except urllib.error.HTTPError as e: print(e.read().decode()[:800]); sys.exit(1)
for p in d["candidates"][0]["content"]["parts"]:
  if "inlineData" in p: open(out,"wb").write(base64.b64decode(p["inlineData"]["data"])); print("ok",out); break
else: print(json.dumps(d)[:800])
