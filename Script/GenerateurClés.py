from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization

clésPrivée = ec.generate_private_key(ec.SECP256R1())
clésPrivéePEM = clésPrivée.private_bytes(
    encoding=serialization.Encoding.PEM,
    encryption_algorithm=serialization.NoEncryption(),
    format=serialization.PrivateFormat.PKCS8
    )

clésPublic = clésPrivée.public_key()
clésPublicPEM = clésPublic.public_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PublicFormat.SubjectPublicKeyInfo)

path = '../Certs/'

with open(path+'public_key.pem','w') as f:
    f.write(clésPublicPEM.decode().strip())

with open(path+'private_key.pem','w') as f:
    f.write(clésPrivéePEM.decode().strip())
