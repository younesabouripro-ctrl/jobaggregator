def TrouverMeilleurPhrases(lemms1,lemms2):
    if not lemms1 or not lemms2:
        return "Au moins une absence de phrase"
    
    l1 = set(lemms1)
    l2 = set(lemms2)

    l1interl2 = len(l1 & l2)
    l1unionl2 = len(l1 | l2)

    try:
        return l1interl2 / l1unionl2
    except ZeroDivisionError:
        return 0