from sentence_transformers import SentenceTransformer
print("\033[1;34;41mInstallation du modèle...")
model = SentenceTransformer('all-MiniLM-L6-v2')
print("\033[1;34;41mInstallation du modèle sur le disque dur...")
model.save('Model-Mini')