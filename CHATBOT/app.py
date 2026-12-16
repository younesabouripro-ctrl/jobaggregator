from contextlib import asynccontextmanager
from fastapi import FastAPI,Request,status
from fastapi.responses import JSONResponse
from pydantic import BaseModel,ConfigDict
from dotenv import load_dotenv
from Chatbot import LLM
import jwt
import os

load_dotenv()
class Body(BaseModel):
    model_config = ConfigDict(strict=True,extra='forbid')
    question:str

@asynccontextmanager
async def LifeSpan(app:FastAPI):
    app.state.objet = LLM()

    yield

    app.state.objet = None

app = FastAPI(lifespan=LifeSpan,title='CHATBOT')

IPAUTORISÉ = {"127.0.0.1"}
CléPublique = os.getenv('CléPublic')

@app.middleware('http')
async def FIREWALL(req:Request,étape_suivante):
    AdresseIp = req.client.host

    if AdresseIp not in IPAUTORISÉ:
        return JSONResponse(content={"details":"Erreur d'authentification"},status_code=status.HTTP_401_UNAUTHORIZED)
    
    return await étape_suivante(req)
@app.middleware('http')
async def VerifToken(req:Request,étape_suivante):
    token = req.cookies.get('token','')
    if not token:
        return JSONResponse(content={"details":"Erreur d'authentification"},status_code=status.HTTP_401_UNAUTHORIZED)
    
    try:
        jwt.decode(token,CléPublique,algorithms='ES256')
    except jwt.ExpiredSignatureError:
        return JSONResponse(content={"details":"Erreur d'authentification"},status_code=status.HTTP_401_UNAUTHORIZED)
    except jwt.InvalidTokenError:
        return JSONResponse(content={"details":"Erreur d'authentification"},status_code=status.HTTP_401_UNAUTHORIZED)
    except Exception:
        return JSONResponse(content={"details":"Erreur d'authentification"},status_code=status.HTTP_401_UNAUTHORIZED)
    
    return await étape_suivante(req)

@app.get('/chatbot')
async def root(body:Body):
    return app.state.objet.Question(body.question)