# from edz import F ; f=F('zone/land.js'); f.rep(old,new); f.save()    keeps the line ends of the file
class F:
    def __init__(s,name,root='D:/Projects/Race-game-/dist/'):
        s.p=root+name;t=open(s.p,encoding='utf8',newline='').read();s.crlf='\r\n' in t;s.t=t.replace('\r\n','\n')
    def rep(s,a,b,n=1):
        c=s.t.count(a);assert c==n,(s.p,c,a[:160]);s.t=s.t.replace(a,b);return s
    def save(s):
        open(s.p,'w',encoding='utf8',newline='').write(s.t.replace('\n','\r\n') if s.crlf else s.t)
