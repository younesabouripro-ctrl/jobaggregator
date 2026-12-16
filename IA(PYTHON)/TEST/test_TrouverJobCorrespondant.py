from Similarité import TrouverJobCorrespondant
from unittest.mock import MagicMock
from geopy.distance import geodesic
import numpy as np
import json

def test_ExtraireOffreParPage(mocker):
    with open('TEST/ExempleReponse.json','r') as f:
        contenu = json.load(f)

    mocker.patch('Similarité.spacy.load')
    mocker.patch('Similarité.SentenceTransformer')
    mocker.patch('os.path.exists', return_value=True)

    mock_reponse = MagicMock()
    mock_reponse.json.return_value = contenu
    mocker.patch('Similarité.requests.get',return_value=mock_reponse)
    
    objet = TrouverJobCorrespondant()
    offres = objet.ExtraireOffreParPage(page=0,size=50,ApiKey=1234)

    assert isinstance(offres,dict)
    assert 'offre 1' in offres

def test_ComparerProfils(mocker):
    contenu = {
        "offre 1": {
            "id": "123",
            "profession": {
                "langContent": {"en": {"displayName": "Developpeur Fullstack"}}
            },
            "skillsList": [{"name": "Angular"}, {"name": "Javascript"}]
        }
    }

    mocker.patch('Similarité.spacy.load')
    mocker.patch('Similarité.SentenceTransformer')
    mocker.patch('os.path.exists', return_value=True)

    mock_tensor = MagicMock()
    mock_tensor.__getitem__(0).detach().cpu().numpy.return_value = np.array([0.9])

    mocker.patch('Similarité.util.cos_sim',return_value=mock_tensor)

    objet = TrouverJobCorrespondant()
    OffresCorrespondante = objet.ComparerProfils(intitulé='fullstack',allOffres=contenu,skills=['Angular','HTML5','Javascript'])


    assert isinstance(OffresCorrespondante,dict)
    assert OffresCorrespondante

def test_TrouverPhraseDescriptive(mocker):
    mocker.patch('Similarité.spacy.load')
    mocker.patch('Similarité.SentenceTransformer')
    mocker.patch('os.path.exists', return_value=True)

    resultatTokenisation =  {
    "Concepteur": ["concepteur"],
    "développeur": ["développeur"],
    "confirmé": ["confirmer"],
    "vous disposez d'au moins 2 ans d'expériences en développement en Java.": [
        "disposer", "an", "expérience", "développement", "java"
    ],
    "Nous recherchons des développeurs passionnés qui se démarquent par leur culture technologique, leur esprit d’équipe et leur pragmatisme.": [
        "rechercher", "développeur", "passionner", "démarquer", "culture", 
        "technologique", "esprit", "équipe", "pragmatisme"
    ],
    "Nous offrons un environnement bienveillant où le partage est une valeur clé tant entre nous qu'envers la communauté open source.": [
        "offrir", "environnement", "bienveiller", "partage", "valeur", 
        "cler", "communauté", "open", "sourc"
    ],
    "Au sein d'une équipe, vos miss": ["sein", "équipe", "miss"]
    }

    mocker.patch('Similarité.TokenisationPhrase',return_value=resultatTokenisation)

    contenu = {
    "offre 1": [
        {
            "descriptionPreview": "Concepteur-développeur confirmé, vous disposez d'au moins 2 ans d'expériences en développement en Java.\nNous recherchons des développeurs passionnés qui se démarquent par leur culture technologique, leur esprit d’équipe et leur pragmatisme.\nNous offrons un environnement bienveillant où le partage est une valeur clé tant entre nous qu'envers la communauté open source.\nAu sein d'une équipe, vos miss"
        },{'score':0.6}
    ]
    }
    objet = TrouverJobCorrespondant()
    resultatTest = objet.TrouverPhraseDescriptive(OffreCorrespond=contenu)

    assert resultatTest["offre 1"][-1]['description']

def test_TrieParLieu(mocker):
    mocker.patch('Similarité.spacy.load')
    mocker.patch('Similarité.SentenceTransformer')
    mocker.patch('os.path.exists', return_value=True)
    
    mocker_Distance = MagicMock()
    mocker_Distance.kilometers = 10.5

    mocker.patch('Similarité.geodesic',return_value=mocker_Distance)

    contenu = {
        "offre 1": [
            {
                "_geoloc": [{"lat": 48.8397, "lng": 2.2399}] # Coordonnées Boulogne
            },
            {"score": 0.8},
            {"description": "Une superbe opportunité technique"}
        ]
    }

    objet = TrouverJobCorrespondant()
    resultatTest = objet.TrieParLieu(
        LocCandidiat=(48.8566, 2.3522), 
        distanceSouhaité=50, 
        Offre=contenu
        )

    assert "offre 1" in resultatTest
    assert resultatTest["offre 1"][3]['distance'] == 10.5
