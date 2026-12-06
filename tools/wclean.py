import re
def clean(t):
    t = re.sub(r'<ref[^>]*/>', '', t); t = re.sub(r'<ref[^>]*>.*?</ref>', '', t, flags=re.S)
    t = re.sub(r'<!--.*?-->', '', t, flags=re.S)
    for _ in range(3): t = re.sub(r'\{\{(?:lang|lang-de|nowrap|sc|smallcaps|small|em|larger|smaller|uc|pline|ls|Ls|gap|di|dropinitial|hws|hwe)\|(?:[a-z]{2}\|)?([^{}|]*)(?:\|[^{}]*)?\}\}', r'\1', t, flags=re.I)
    t = re.sub(r'\{\{[^{}]*\}\}', '', t)
    t = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', t)
    t = re.sub(r"'''?", '', t); t = re.sub(r'<br\s*/?>', '\n', t); t = re.sub(r'</?(?:span|div|center|small|big|i|b|u|sup|sub|p)[^>]*>', '', t)
    t = t.replace('&nbsp;', ' ').replace('&#32;', ' ')
    t = re.sub(r'^[:;*#]+\s*', '', t, flags=re.M)
    return t
def poems(text):
    return [clean(m) for m in re.findall(r'<poem[^>]*>(.*?)</poem>', text, flags=re.S | re.I)]
