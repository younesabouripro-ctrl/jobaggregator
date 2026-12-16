from sentence_transformers import SentenceTransformer, util
from TrouverMP import TrouverMeilleurPhrases
from TokenPhrase import TokenisationPhrase
from dotenv import load_dotenv
import requests
from geopy.distance import geodesic
import os
import spacy
import json
import time

class TrouverJobCorrespondant:
    def __init__(self):
        self.model_path = "./Model-Mini"
        self.nlp = spacy.load("fr_core_news_sm")
        
        if os.path.exists(self.model_path):
            print("Chargement du model en memoire")
            self.model = SentenceTransformer(self.model_path)
        else:
            raise FileNotFoundError(f"Le modèle IA est introuvable dans {self.model_path}...")

    def ExtraireOffreParPage(self, ApiKey, page=0, size=200):
        if not ApiKey:
            raise ValueError("Aucune clé API detectée")
        headers = {"X-API-Key": ApiKey}
        Alloffres = {}
        index = 0
        current_page = 0
        page_size = 200

        while True:
            reponse = requests.get(
                url="https://epi-api.welovedevs.com/v1",
                headers=headers,
                params={"size": page_size, "page": current_page},
            )
            reponse.raise_for_status()
            data = reponse.json()
            offres = data.get("values", [])
            total = data.get("totalCount", 0)

            for offre in offres:
                index += 1
                Alloffres[f"offre {index}"] = offre

            current_page += 1
            if index >= total or not offres:
                break
            time.sleep(1)

        if not Alloffres:
            raise ValueError("Aucune offre récupérée")
        return Alloffres
    
    def ComparerProfils(self, skills: list, intitulé: str, allOffres: dict):
        skills_candidat_str = " ".join(skills) if skills else ""
        intitulé_emb = self.model.encode(intitulé)
        skills_emb = self.model.encode(skills_candidat_str)

        cles_offres = []
        intitules_postes = []
        skills_postes = []

        for key, value in allOffres.items():
            Profession = value.get('profession', {})
            English = Profession.get('langContent', {}).get('en', {})
            intitule_poste = English.get('displayName', "")

            allSkills = value.get('skillsList', [])
            skills_poste = " ".join([s.get('name', "") for s in allSkills])

            if not skills_poste and not intitule_poste:
                continue

            cles_offres.append(key)
            intitules_postes.append(intitule_poste)
            skills_postes.append(skills_poste)

        if not cles_offres:
            raise KeyError("Aucune offre valide à comparer.")

        intitules_postes_emb = self.model.encode(intitules_postes)
        skills_postes_emb = self.model.encode(skills_postes)
        compare_intitules = util.cos_sim(intitulé_emb, intitules_postes_emb)[0].detach().cpu().numpy()
        compare_skills = util.cos_sim(skills_emb, skills_postes_emb)[0].detach().cpu().numpy()

        OffresCorrespond = {}
        for idx, key in enumerate(cles_offres):
            score_intitule = compare_intitules[idx]
            score_skills = compare_skills[idx]

            score_final = float((score_intitule + score_skills) / 2)
            OffresCorrespond[key] = [allOffres[key], {"score": score_final}]
        
        return OffresCorrespond

    def TrouverPhraseDescriptive(self,OffreCorrespond):
        if not OffreCorrespond:
            raise KeyError('Aucune offre donnée')
        meilleurPhraseParOffre = {}
        OffrePropre = {}

        for key,value in OffreCorrespond.items():
            PhrasePropre = TokenisationPhrase(value=value,nlp=self.nlp)
            if not PhrasePropre:
                continue
            scores = {phrase: 0.0 for phrase in PhrasePropre.keys()}
            for idxPhrase,phrase in PhrasePropre.items():
                for autrePhrase in PhrasePropre.values():
                    if phrase == autrePhrase:
                        continue
                    score = TrouverMeilleurPhrases(phrase,autrePhrase)
                    scores[idxPhrase] += score
            
                    meilleurPhrase = max(scores,key=scores.get)
                    meilleurPhraseParOffre[key] = meilleurPhrase
        for keyy, valuee in OffreCorrespond.items():
            if keyy in meilleurPhraseParOffre.keys():
                valuee.append({"description":meilleurPhraseParOffre[keyy]})
                OffrePropre[keyy] = valuee
        
        OffrePropreFiltré = sorted(
            OffrePropre.items(), 
            key=lambda item: item[1][1]["score"], 
            reverse=True
        )
        return {key: value for key, value in OffrePropreFiltré}
    
    def TrieParLieu(self,LocCandidiat:tuple,distanceSouhaité:float,Offre:dict):
        offrePropre = {}
        for key,value in Offre.items():
            geoloc = value[0].get('_geoloc')
            if not geoloc:
                continue
            coordonnée = value[0].get('_geoloc','')[0]
            latitude = coordonnée['lat']
            longitude = coordonnée['lng']
            position = (latitude,longitude)

            distance = geodesic(position,LocCandidiat).kilometers

            if distance < distanceSouhaité:
                value.append({'distance':distance})
                offrePropre[key] = value
        offreTrié = dict(sorted(
                        offrePropre.items(),
                        key=lambda item: item[1][3]['distance']))
        return offreTrié