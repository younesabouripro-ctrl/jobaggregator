import requests
from dotenv import load_dotenv
import os
import json

load_dotenv()

def RequestApi(size:int,page:int,ApiKey):
    headers = {
        "X-API-Key":ApiKey
        }
    
    query = {
        "size":size,
        "page":page
        }
    
    try:
        reponse = requests.get(url="https://epi-api.welovedevs.com/v1",headers=headers,params=query)
        reponse.raise_for_status()

        print(reponse.json())

        with open('ExempleReponse.json','w',encoding='utf8') as f:
            json.dump(reponse.json(),f,indent=4,ensure_ascii=False)
    except Exception as e:
        return print(f"Erreur d'envoi de la requète: {e}")

RequestApi(size=50,page=0,ApiKey=os.getenv('APIKEY'))