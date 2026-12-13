"""Check the owner's Google Business Profile review access without exporting content."""
import os
import json
import re
import urllib.request
import urllib.parse
import urllib.error

def check():
    client, secret, token, location = [os.getenv('GBP_'+k) for k in ('CLIENT_ID','CLIENT_SECRET','REFRESH_TOKEN','LOCATION')]
    if not all([client,secret,token,location]):
        return 'oauth_not_configured'
    if not re.fullmatch(r'accounts/[0-9]+/locations/[0-9]+',location):
        return 'invalid_location'
    payload = urllib.parse.urlencode(dict(client_id=client,client_secret=secret,
        refresh_token=token,grant_type='refresh_token')).encode()
    with urllib.request.urlopen('https://oauth2.googleapis.com/token',data=payload,timeout=20) as res:
        access=json.load(res)['access_token']
    url = 'https://mybusiness.googleapis.com/v4/'+location+'/reviews?pageSize=1&orderBy=updateTime%20desc'
    request=urllib.request.Request(url,headers={'Authorization':'Bearer '+access})
    with urllib.request.urlopen(request,timeout=20) as res:
        item=json.load(res).get('reviews',[])
    return 'api_read_ok' if item else 'no_reviews'

if __name__=='__main__':
    try:
        state=check()
    except urllib.error.HTTPError as exc:
        state='http_'+str(exc.code)
    except Exception as exc:
        state=type(exc).__name__
    print('Google:',state)
    with open(os.environ['GITHUB_ENV'],'a') as out:
        print('GBP_STATUS='+state,file=out)
