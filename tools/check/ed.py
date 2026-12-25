import sys
class F:
    def __init__(s,p): s.p=p; s.t=open(p).read()
    def sub(s,o,n,c=1):
        k=s.t.count(o); assert k==c,(s.p,k,o[:80]); s.t=s.t.replace(o,n)
    def save(s): open(s.p,'w').write(s.t)
