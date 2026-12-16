from TrouverMP import TrouverMeilleurPhrases

def test_TrouverMeilleurPhrasesVide():

    resultatTest = TrouverMeilleurPhrases(lemms1=[],lemms2=[])

    assert resultatTest == 'Au moins une absence de phrase'

def test_TrouverMeilleurPhrasesZero():
    lemms1 = ['rechercher', 'développeur', 'passionner', 'démarquer', 'culture', 'technologique', 'esprit', 'équipe', 'pragmatisme']
    resultatTest = TrouverMeilleurPhrases(lemms1=lemms1,lemms2=[0])

    assert resultatTest == 0