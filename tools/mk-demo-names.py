#!/usr/bin/env python3
"""把匯入檔（含 matches 事件）的隊名、球員姓名換成虛構的，給截圖用。用法：mk-demo-names.py 輸入.json 輸出.json"""
import json,sys,random
random.seed(7)
d=json.load(open(sys.argv[1],encoding='utf8'))
TEAMS=['白鷺隊','黑鳶隊','藍鵲隊','綠繡眼隊','紅隼隊','黃鸝隊','灰鶴隊','山貓隊','海豚隊','飛鷹隊','雪豹隊','石虎隊']
SUR='王李張陳林黃吳劉蔡楊許鄭謝郭洪曾周';GIV='小明 小華 家豪 怡君 雅婷 志明 美玲 俊宏 淑芬 建宏 佳穎 宗翰 欣怡 冠宇 子涵 品妤 柏翰 宜蓁'.split()
tmap={};pmap={}
def tn(n):
    if n not in tmap:tmap[n]=TEAMS[len(tmap)]
    return tmap[n]
def pn(n):
    if not n:return n
    if n not in pmap:pmap[n]=random.choice(SUR)+random.choice(GIV)
    return pmap[n]
for c in d['cups']:
    c['name']='範例盃'
    for t in c['teams']:
        t['team']['name']=tn(t['team']['name'])
        for p in t['team']['players']:p['name']=pn(p['name'])
for m in d.get('matches',[]):
    for e in m['events']:
        x=e['data']
        if e['type']=='MATCH_CREATED':x['info']['name']='範例盃'
        if e['type']=='TEAM_NAME_SET':x['value']=tn(x['value'])
        if e['type']=='PLAYER_NAME_SET':x['name']=pn(x['name'])
json.dump(d,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False)
print('ok',tmap)
