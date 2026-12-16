def TokenisationPhrase(nlp,value):
    offre = value[0]
    
    description = offre.get("descriptionPreview","")
    if not description:
        raise ValueError("Aucune Description")

    doc = nlp(description)
    PhrasePropre = {}
    for phrase in doc.sents:
        motPropre = []
        for mot in phrase:
            if not mot.is_stop and not mot.is_punct and mot.is_alpha:
                motPropre.append(mot.lemma_.lower())
        
        if motPropre:
            PhrasePropre[str(phrase)] = motPropre
    
    return PhrasePropre