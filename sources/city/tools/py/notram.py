import re
f='D:/Projects/_shibuya/tools/sites.mjs';s=open(f,encoding='utf8',newline='').read()
i=s.index(" // ---- the square west of the station: the old green carriage");j=s.index(" put('clock',24,33,")
print(s[i:j][:200].replace('\n','|'),'...',len(s[i:j]))
s=s[:i]+" // ---- the square west of the station: a clock to meet under (the old green carriage stood here until v16.54; the owner: a train belongs on rails)\n"+s[j:]
open(f,'w',encoding='utf8',newline='').write(s)
