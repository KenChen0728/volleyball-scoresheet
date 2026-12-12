#!/usr/bin/env python3
"""12/13 Firebase 規則靜態檢查（不連線、不需要模擬器）。
用法：python3 tools/check-rules.py [正式規則] [測試規則]
檢查：
1. 兩份都是合法 JSON，最外層 .read/.write 都是 false（預設全部拒絕）。
2. 測試規則的 lic/cfg、lic/iss 一律不能寫（.write 是 false），測試專案沒有人能發授權。
3. 測試規則和正式規則只差在上面兩個 .write；其他規則一字不差，測試環境才測得到正式規則的行為。
4. 比賽 m/$code 的寫入一定要登入（auth != null），而且只有擁有者（o）能寫；被封鎖的 b/$uid 不能讀寫。
5. 每個節點都有 $other: false 擋多餘欄位（m/$code、w/$uid、lic/cfg、lic/iss、lic/u/$id/$dev）。
只檢查規則檔案的內容；真正的允許／拒絕要用 Firebase 模擬器或測試專案實測（見 compat1211/rules-cases.md）。"""
import json, sys

def load(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)['rules']

def get(r, *path):
    for k in path:
        r = r[k]
    return r

def main(prod_p='tools/firebase-rules.json', test_p='tools/firebase-rules-test.json'):
    bad = []
    def ok(name, cond):
        print(('ok   ' if cond else 'FAIL ') + name)
        if not cond:
            bad.append(name)
    try:
        prod, test = load(prod_p), load(test_p)
    except Exception as e:
        print('FAIL 讀不到或不是合法 JSON：', e)
        return 1
    for n, r in (('正式', prod), ('測試', test)):
        ok(n + '：最外層預設拒絕', r.get('.read') is False and r.get('.write') is False)
    ok('測試：lic/cfg 不能寫', get(test, 'lic', 'cfg').get('.write') is False)
    ok('測試：lic/iss 不能寫', get(test, 'lic', 'iss').get('.write') is False)
    # 把測試規則的兩個 .write 換回正式的值後，兩份要完全一樣
    t2 = json.loads(json.dumps(test))
    for k in ('cfg', 'iss'):
        t2['lic'][k]['.write'] = get(prod, 'lic', k).get('.write')
    ok('測試和正式只差 lic/cfg、lic/iss 的寫入', t2 == prod)
    for n, r in (('正式', prod), ('測試', test)):
        m = get(r, 'm', '$code')
        ok(n + '：比賽寫入要登入、只有擁有者', 'auth != null' in m['.write'] and "child('o').val() === auth.uid" in m['.write'])
        ok(n + '：被封鎖的裝置不能讀寫', "child('b').child(auth.uid).exists()" in m['.read'] and "child('b').child(auth.uid).exists()" in m['.write'])
        ok(n + '：觀看者只能寫自己的 w/$uid', 'auth.uid === $uid' in get(m, 'w', '$uid')['.write'])
        for path in (('m', '$code'), ('m', '$code', 'w', '$uid'), ('lic', 'cfg'), ('lic', 'iss'), ('lic', 'u', '$id', '$dev')):
            ok(n + '：' + '/'.join(path) + ' 擋多餘欄位', get(r, *path).get('$other', {}).get('.validate') is False)
    print('check-rules', 'ok' if not bad else 'fail', len(bad))
    return 1 if bad else 0

if __name__ == '__main__':
    sys.exit(main(*sys.argv[1:3]))
