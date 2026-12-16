from Chatbot import LLM

def test_Chatbox():
    objet = LLM()
    resultatTest = objet.Question('Comment tu vas?')

    assert isinstance(resultatTest,str)