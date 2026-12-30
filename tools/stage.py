# 試し版を作る: dev の組み立てたもの（GitHub Pages で配るファイルだけ）を、指定した場所（main の test/）にコピーする。
# ホーム画面に置いたとき本番と見分けられるよう、manifest の名前に「試し版」を付ける。
import json, os, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
if os.path.isdir(dst): shutil.rmtree(dst)
os.makedirs(dst)
for f in ['index.html','sw.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','leaflet.js','leaflet.css']:
    if os.path.exists(os.path.join(src,f)): shutil.copy2(os.path.join(src,f), os.path.join(dst,f))
shutil.copytree(os.path.join(src,'manual'), os.path.join(dst,'manual'))
# 帰路高速アプリ（kosoku/）も試し版に入れる。ホーム画面で本番と見分けられるよう、名前に「試し版」を付ける
if os.path.isdir(os.path.join(src,'kosoku')):
    shutil.copytree(os.path.join(src,'kosoku'), os.path.join(dst,'kosoku'))
    km=json.load(open(os.path.join(dst,'kosoku','manifest.webmanifest'),encoding='utf8'))
    km['name']='試し版 '+km['name'];km['short_name']='試し版 帰路'
    json.dump(km,open(os.path.join(dst,'kosoku','manifest.webmanifest'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
# ボイスメモ要約アプリ（voice-memo/）も試し版に入れる。名前に「試し版」を付ける（メモの保存場所も本番と別になる）
if os.path.isdir(os.path.join(src,'voice-memo')):
    shutil.copytree(os.path.join(src,'voice-memo'), os.path.join(dst,'voice-memo'))
    vm=json.load(open(os.path.join(dst,'voice-memo','manifest.webmanifest'),encoding='utf8'))
    vm['name']='試し版 '+vm['name'];vm['short_name']='試し版 ボイス'
    json.dump(vm,open(os.path.join(dst,'voice-memo','manifest.webmanifest'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
# 除外高速の管理帳（jogai/）も試し版に入れる。名前に「試し版」を付ける（記録の保存場所も本番と別になる）
if os.path.isdir(os.path.join(src,'jogai')):
    shutil.copytree(os.path.join(src,'jogai'), os.path.join(dst,'jogai'))
    jm=json.load(open(os.path.join(dst,'jogai','manifest.webmanifest'),encoding='utf8'))
    jm['name']='試し版 '+jm['name'];jm['short_name']='試し版 除外'
    json.dump(jm,open(os.path.join(dst,'jogai','manifest.webmanifest'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
m=json.load(open(os.path.join(dst,'manifest.webmanifest'),encoding='utf8'))
m['name']='試し版 '+m['name'];m['short_name']='試し版'
json.dump(m,open(os.path.join(dst,'manifest.webmanifest'),'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('試し版を', dst, 'に作りました')
