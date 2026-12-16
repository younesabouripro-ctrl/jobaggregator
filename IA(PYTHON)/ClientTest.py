from dotenv import load_dotenv
import datetime
import argparse
import requests
import json
import time
import jwt
import os

load_dotenv()

def ClientTest(creerFichier:bool=False):
    
    cléPrivée = os.getenv('CésPrivée')

    payload = {
            'iss':"client-test",
            'exp':datetime.datetime.now() + datetime.timedelta(milliseconds=17)
        }
    
    token = jwt.encode(payload,cléPrivée,algorithm='ES256')

    headers = {
        'authorization':f'Bearer {token}'
        }

    body = {
        'apiKey':os.getenv('APIKEY'),
        'size':100,
        "page":0,
        "intitule":"fullstack",
        "competence":['Angular','HTML5','Javascript','docker']
        }
    try:
        reponse = requests.post(url='http://localhost:8000/offres',json=body,headers=headers)
        reponse.raise_for_status()

        if creerFichier:
            with open('Client.json','w') as f:
                json.dump(reponse.json(),f,indent=2,ensure_ascii=False)
                print(len(reponse.json()))
                return
        print(reponse.json())
        return
    except Exception as e:
        print("Erreur: ",e)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Client test pour le micro service")

    parser.add_argument("--file",action="store_true",help="Creer un fichier json avec la requète au lieu du print")

    args = parser.parse_args()

    if args.file:
        start = time.perf_counter()
        ClientTest(creerFichier=True)
        print("-------- DURÉE D'EXÉCUTION --------")
        print(f"\033[1;34;41m{time.perf_counter()-start}")
    else:
        start = time.perf_counter()
        ClientTest()
        print("-------- DURÉE D'EXÉCUTION --------")
        print(f"\033[1;34;41m{time.perf_counter()-start}")