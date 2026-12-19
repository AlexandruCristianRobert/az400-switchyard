"""Create on-device speech tokens. No cloud API or personal data."""
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
from kokoro_onnx.tokenizer import Tokenizer
from phonemizer.backend import EspeakBackend

root = Path(__file__).resolve().parents[1]
output = root / 'public' / 'audio'
tokenizer = Tokenizer()
english = EspeakBackend('en-us', preserve_punctuation=True, with_stress=True)
words = {
    'OIDC': 'O I D C', 'PRs': "P R's", 'PR': 'P R', 'CI/CD': 'C I and C D',
    'CI': 'C I', 'CD': 'C D', 'IaC': 'I A C', 'AZ-400': 'A Z four hundred',
    'GitHub': 'Git Hub', 'YAML': 'yammel', 'KQL': 'K Q L', 'JSON': 'Jay son',
    'AppRequests': 'App Requests', 'AppDependencies': 'App Dependencies', 'ItemCount': 'Item Count',
    'TimeGenerated': 'Time Generated', 'NuGet': 'New Get', 'CODEOWNERS': 'code owners',
    'dependsOn': 'depends on', 'stageDependencies': 'stage dependencies',
    'DevOps': 'Dev Ops', 'OpenID': 'Open I D', 'JWT': 'J W T', 'RBAC': 'ar back',
    'git-fat': 'git fat', 'SDK': 'S D K', 'HTML': 'H T M L', 'API': 'A P I',
    'LFS': 'L F S', 'PAT': 'P A T', 'VM': 'V M', 'VMs': 'V Ms', 'HTTPS': 'H T T P S',
    'HTTP': 'H T T P', 'URI': 'U R I', 'URL': 'U R L', 'CLI': 'C L I', 'AKS': 'A K S',
    'WIP': 'work in progress', 'Lead time': 'Leed time', 'lead time': 'leed time',
    'npm': 'N P M', 'SemVer': 'Sem Ver', 'JUnit': 'J unit', 'DAST': 'dast', 'SAST': 'sast',
    'SQL': 'S Q L', 'ID': 'I D', 'IDs': "I D's", 'SLA': 'S L A', 'P95': 'P ninety five',
}
symbols = {'/':'slash', '@':'at', '$':'dollar', '.':'dot', ':':'colon', '_':'underscore',
           '(': 'open parenthesis', ')':'close parenthesis', '{':'open brace','}':'close brace',
           '[':'open bracket', ']':'close bracket', '-':'dash', '+':'plus', '=':'equals',
           '%':'percent', '?':'question mark', '*':'star', '#':'hash', '|':'pipe'}

def chunks(text):
    text = text.replace(chr(96), '').replace('→', ', then ')
    for key, value in words.items():
        text = re.sub(r'\b'+re.escape(key)+r'\b', value, text)
    text = re.sub(r'\s+', ' ', text).strip()
    if not text.endswith(('.', '?', '!')):
        text += '.'
    sounds = english.phonemize([text], strip=True)[0]
    sounds = ''.join(c for c in sounds if c in tokenizer.vocab).strip()
    if not any(c.isalpha() for c in sounds):
        raise ValueError('No pronounceable text for '+text)
    parts = []
    while len(sounds) > (100 if not parts else 155):
        size = min(95 if not parts else 150, len(sounds)-22)
        cut = max(sounds.rfind(c, 28, size) for c in ('.', '?', '!', ',', ';'))
        if cut < 0:
            cut = sounds.rfind(' ', 28, size)
        if cut < 0:
            cut = size
        parts.append(sounds[:cut+1].strip())
        sounds = sounds[cut+1:].strip()
    if sounds:
        parts.append(sounds)
    return [base64.b64encode(bytes(tokenizer.tokenize(s))).decode('ascii') for s in parts]

def read_module(path, name):
    text = "import {"+name+"} from './src/"+path+".mjs';process.stdout.write(JSON.stringify("+name+"))"
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',text], cwd=root))
def store(name, result):
    (output/(name+'.json')).write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
    print(name,len(result),flush=True)

assessments = read_module('assessment/index', 'items')
extensions = read_module('extensions/index', 'extensions')
def question_pack(name, questions):
    data = {}
    for q in questions:
        prompt = q.get('context','')+' '+q['prompt']
        if q.get('exhibit'):
            prompt += ' Refer to the exhibit on screen.'
        answers = [o['label'] for o in q['options']]
        options = [chunks(label) for label in answers]
        if len(set(map(tuple,options))) != len(options):
            print('Reading punctuation',q['id'],flush=True)
            options = [chunks(''.join((' '+symbols[c]+' ') if c in symbols else c for c in label)) for label in answers]
        assert len(set(map(tuple,options))) == len(options),q['id']
        data[q['id']] = dict(q=chunks(prompt),o=options,e=chunks(q['rule']),
                            why=[chunks(o['feedback']) if i not in q['correct'] else None for i,o in enumerate(q['options'])])
    store(name,data)
for group in ('placement','a','b'):
    question_pack('assessment-'+group, [q for q in assessments if q['form'] == group])
question_pack('extensions', extensions)
stories = read_module('incidents/index','incidents')
store('briefings',{s['id']:dict(q=chunks(s['brief']+' '+s['stakes']),e=chunks(s['rule'])) for s in stories})
lessons = (read_module('assessment/bridge-teams','bridgeTeams') +
           read_module('assessment/bridge-pipelines','bridgePipelines') +
           read_module('assessment/bridge-ops','bridgeOps'))
proposals = read_module('assessment/peer', 'peer')
store('short-lessons',{x['id']:dict(q=chunks(x['example']),e=chunks(x['rule'])) for x in lessons})
store('proposals',{x['id']:dict(q=chunks(x['person']+' says, '+x['comment']),e=chunks(x['rule'])) for x in proposals})

# Preserve already proofread pronunciations for the earlier question bank.
# Re-render all fields that changed in this edition.
revised = {
    'cp-closed-bug':['q'], 'cp-two-trackers':['q'], 'cp-load-threshold':['e'],
    'cp-preview-access':['q','o','e'], 'cp-catalog':['q','e'],
    'cp-retention-target':['q'], 'cp-cache-immutable':['o','e']
}
bank = json.loads((root / 'src' / 'data' / 'bank.json').read_text(encoding='utf-8'))
for q in bank['questions']:
    if q['id'] not in revised:
        continue
    path = output/(q['th']+'.json')
    voice = json.loads(path.read_text(encoding='utf-8'))
    dest = voice[q['id']]
    for field in revised[q['id']]:
        if field=='o':
            labels=q['o']
            if q['id']=='cp-cache-immutable':
                labels=['Quoted S D K version macro, then the unquoted lock file path.',
                        'Quoted S D K version macro, then the quoted lock file name.',
                        'Quoted S D K, then the unquoted lock file path.',
                        'Quoted S D K, then the quoted lock file name.']
            dest[field]=[chunks(l) for l in labels]
        else:
            dest[field]=chunks(q[field]+(' Read the exhibit on screen.' if field=='q' and q.get('exhibit') else ''))
    store(q['th'],voice)
# An automated check compares this content digest whenever the authors edit a form.
def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
store('voice-index',{'assessment':digest(assessments),'extensions':digest(extensions),'briefings':digest([[s['id'],s['brief'],s['stakes'],s['rule']] for s in stories]),
                     'shorts':digest([[x['id'],x['example'],x['rule']] for x in lessons]),
                     'proposals':digest([[x['id'],x['comment'],x['rule']] for x in proposals])})
