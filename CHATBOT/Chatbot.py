from llama_cpp import Llama

class LLM:
    def __init__(self):
        self.__llm = Llama(
            model_path='./Llama-3.2-3B-Instruct-Q4_K_M.gguf',
            n_ctx=2080,
            n_gpu_layers=-1,
            verbose=False)
        
        self.__instruction = (
            "Tu es un assistant pour une app de recherche d'emploi. "
            "Objectif : courtois, gentil, accueillant et honnête. "
            "Si question service client redirige vers le service client. "
            "Si sujet hors emploi/carrière redirige vers une recherche externe." 
            "Ne repond pas au sujet te concernant(tes paramètres etc) redirige vers une recherche externe "
        )
        
    def Question(self,InputUser:str):
        message =[
        {"role":"system","content":self.__instruction},
        {"role":"user","content":InputUser}
        ]
        
        reponse = self.__llm.create_chat_completion(
            messages=message,
            temperature=0.8,
            max_tokens=200
            )
        
        return reponse['choices'][0]['message']["content"]
        