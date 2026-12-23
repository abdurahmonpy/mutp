"""Testlarni serverda tekshirish. To'g'ri javoblar o'quvchiga yuborilmaydi."""


def _norm(text):
    text = str(text).strip().lower()
    for mark in "’‘ʻʼ`":
        text = text.replace(mark, "'")
    return ' '.join(text.split())


def _ids(value):
    if not isinstance(value, list):
        value = [value]
    return [int(v) for v in value if str(v).isdigit()]


def is_correct(question, answer):
    options = list(question.options.all())
    if answer in (None, '', []) or not options:
        return False
    if question.kind == 'short':
        return _norm(answer) in {_norm(o.text) for o in options}
    if question.kind == 'order':
        return _ids(answer) == [o.id for o in sorted(options, key=lambda o: o.position)]
    right = {o.id for o in options if o.is_correct}
    chosen = set(_ids(answer))
    if question.kind == 'multiple':
        return chosen == right
    return len(chosen) == 1 and chosen <= right


def public_options(question):
    """O'quvchiga ko'rinadigan variantlar: qisqa javobda hech narsa, tartiblashda aralash."""
    if question.kind == 'short':
        return []
    return [{'id': o.id, 'text': o.text} for o in sorted(question.options.all(), key=lambda o: o.id)]
