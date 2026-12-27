"""Where muscles attach that Z-Anatomy leaves out, from published anatomy. Used by make_attachments.py.

ROWS: muscle mesh -> [(O or I, bone, reach, only)]. Side endings are left off: a paired bone gets the muscle's.
  reach  how near the muscle has to be, in mm; "+n" is n mm more than where the two come closest
  only   words that narrow the area down (all of them must hold):
         spine / side     the spinous process / the parts beside the midline of a vertebra
         up / down        surfaces that face up / down
         U12 D12 F12 B12 L12 M12   within 12 mm of the muscle's upper, lower, front, back, outer or inner end
         horn             follow the greater horn of the hyoid instead of the muscle
"""

ATLAS, AXIS = "Atlas (C1)", "Axis (C2)"
SPINE = [ATLAS, AXIS, *(f"Vertebra C{n}" for n in range(3, 8)), *(f"Vertebra T{n}" for n in range(1, 13)), *(f"Vertebra L{n}" for n in range(1, 6))]
RIBS = [f"{n} rib" for n in "First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth".split()]
FINGERS = dict(enumerate("first second third fourth fifth".split(), 1))


def spine(kind, top, bottom, reach, only):
    names = {"C1": ATLAS, "C2": AXIS}
    first, last = (SPINE.index(names.get(v, f"Vertebra {v}")) for v in (top, bottom))
    return [(kind, v, reach, only) for v in SPINE[first : last + 1]]


def ribs(kind, first, last, reach, only=""):
    return [(kind, r, reach, only) for r in RIBS[first - 1 : last]]


def cartilages(kind, first, last, reach, only=""):
    return [(kind, f"Costal cartilage of {r.lower()}", reach, only) for r in RIBS[first - 1 : last]]


def digits(kind, part, limb, numbers, reach, only=""):
    return [(kind, f"{part} phalanx of {FINGERS[n]} finger of {limb}", reach, only) for n in numbers]


def metas(kind, part, numbers, reach, only=""):
    return [(kind, f"{FINGERS[n].capitalize()} {part} bone", reach, only) for n in numbers]


ROWS = {
    # Shoulder and arm
    "Subclavius muscle": [("O", "First rib", 3, ""), ("O", "Costal cartilage of first rib", 3, "")],
    "Rhomboid major muscle": spine("O", "T2", "T5", 3, "spine"),
    "Rhomboid minor muscle": spine("O", "C7", "T1", 5, "spine"),
    # The source has the names of its upper and lower parts the wrong way round
    "Ascending part of trapezius muscle": [("O", "Vertebra C7", 5, "spine")],
    "Transverse part of trapezius muscle": spine("O", "C7", "T3", 5, "spine"),
    "Descending part of trapezius muscle": spine("O", "T4", "T12", 5, "spine"),
    "Latissimus dorsi muscle": [("I", "Humerus", 3, ""), *spine("O", "T7", "T12", 4, "spine")],
    "Teres major muscle": [("I", "Humerus", 3, "")],
    "Coracobrachialis muscle": [("I", "Humerus", 2.5, "D50")],
    # Forearm and hand
    "Flexor carpi radialis": [("I", "Second metacarpal bone", 2.5, ""), ("I", "Third metacarpal bone", "+2.5", "")],
    "Flexor digitorum profundus": [("O", "Ulna", 2, "")],
    "Ulnar head of extensor carpi ulnaris": [("I", "Fifth metacarpal bone", "+2", "D12")],
    "Abductor pollicis brevis": [("O", "Scaphoid bone", 2.5, ""), ("O", "Trapezium bone", 2.5, ""), *digits("I", "Proximal", "hand", [1], "+1.5")],
    "Opponens pollicis muscle": [("O", "Trapezium bone", 2.5, ""), ("I", "First metacarpal bone", 3.5, "")],
    "Superficial head of flexor pollicis brevis": digits("I", "Proximal", "hand", [1], "+1.5"),
    "Oblique head of adductor pollicis": metas("O", "metacarpal", [2, 3], 2, "U15"),
    "Transverse head of adductor pollicis": metas("O", "metacarpal", [3], 2),
    "Dorsal interossei muscles of hand": digits("I", "Proximal", "hand", [2, 3, 4], 2),
    "Palmar interossei muscles": [*metas("O", "metacarpal", [2, 4, 5], 1.5), *digits("I", "Proximal", "hand", [2, 4, 5], 2.5)],
    # Hip and thigh
    "Psoas major": spine("O", "T12", "L5", 2, ""),
    "Gluteus maximus muscle": [("O", "Sacrum", 3, ""), ("O", "Coccyx", 3, "")],
    "Gluteus minimus muscle": [("I", "Femur", 2, "D30")],
    "Superior gemellus muscle": [("I", "Femur", 2, "L12")],
    "Inferior gemellus muscle": [("I", "Femur", 2, "L12")],
    "Obturator internus": [("I", "Femur", 3, "L12")],
    "Obturator externus": [("I", "Femur", 2, "L12")],
    "Adductor brevis": [("O", "Hip bone", 3, ""), ("I", "Femur", 5, "")],
    "(Adductor minimus)": [("O", "Hip bone", 3, ""), ("I", "Femur", 2, "")],
    # Leg and foot
    "Plantaris muscle": [("I", "Calcaneus", 3, "D25")],
    "Tibialis posterior muscle": [("O", "Fibula", 2, ""), ("I", "Navicular bone", 2, ""), ("I", "Medial cuneiform bone", 2, "")],
    "Fibularis longus muscle": [("I", "Medial cuneiform bone", 2.5, "M20"), ("I", "First metatarsal bone", 2.5, "M20")],
    "Extensor hallucis longus": [("O", "Fibula", 2, ""), *digits("I", "Distal", "foot", [1], "+2")],
    "Extensor digitorum brevis": [("O", "Calcaneus", 2.5, "")],
    "Extensor hallucis brevis": digits("I", "Proximal", "foot", [1], 2, "F15"),
    "Abductor digiti minimi of foot": [("O", "Calcaneus", 2.5, "")],
    "Flexor digiti minimi of foot": metas("O", "metatarsal", [5], 1.5, "B20"),
    "Quadratus plantae muscle": [("O", "Calcaneus", 2.5, "")],
    "Dorsal interossei muscles of foot": [*metas("O", "metatarsal", [1, 2, 3, 4, 5], 1.5), *digits("I", "Proximal", "foot", [2, 3, 4], 2.5)],
    # Neck, jaw and tongue
    "Posterior belly of digastric muscle": [("O", "Temporal bone", 2.5, "")],
    "Intermediate tendon of digastric muscle": [("I", "Hyoid bone", 1.5, "")],
    "Stylohyoid muscle": [("O", "Temporal bone", 2.5, "U12"), ("I", "Hyoid bone", 1.5, "D12")],
    "Mylohyoid muscle": [("I", "Hyoid bone", 2.5, "")],
    "Sternothyroid muscle": [("O", "Manubrium of sternum", 3, ""), ("I", "Thyroid cartilage", 2, "U15")],
    "Sternohyoid muscle": [("O", "Manubrium of sternum", 3, "")],
    "Platysma": [("I", "Mandible", 2, "")],
    "Genioglossus muscle": [("O", "Mandible", 3, ""), ("I", "Hyoid bone", 2.5, "")],
    "Hyoglossus muscle": [("O", "Hyoid bone", 2, ""), ("O", "Hyoid bone", 2.2, "horn")],
    "Superior head of lateral pterygoid muscle": [("O", "Sphenoid bone", 2, ""), ("I", "Mandible", 2.5, "")],
    "Inferior head of lateral pterygoid muscle": [("O", "Sphenoid bone", 2, ""), ("I", "Mandible", 2, "B15")],
    "Superior pharyngeal constrictor": [("O", "Sphenoid bone", 2, ""), ("O", "Mandible", 2, ""), ("I", "Occipital bone", 2.5, "")],
    "Middle pharyngeal constrictor": [("O", "Hyoid bone", 1.5, "")],
    "Inferior pharyngeal constrictor": [("O", "Thyroid cartilage", 1, ""), ("O", "Cricoid cartilage", 1, "")],
    "Stylopharyngeus muscle": [("O", "Temporal bone", 2, "U12"), ("I", "Thyroid cartilage", "+1.5", "")],
    "Palatopharyngeus muscle": [("I", "Thyroid cartilage", 1, "B8")],
    # Larynx
    "Straight part of cricothyroid muscle": [("O", "Cricoid cartilage", 1.5, "D8"), ("I", "Thyroid cartilage", 1.5, "U6")],
    "Oblique part of cricothyroid muscle": [("O", "Cricoid cartilage", 1.5, "D8"), ("I", "Thyroid cartilage", 1.5, "U6")],
    "Posterior crico-arytenoid muscle": [("O", "Cricoid cartilage", "+1.5", ""), ("I", "Arytenoid cartilage", "+1.5", "")],
    "Lateral crico-arytenoid muscle": [("O", "Cricoid cartilage", 2, ""), ("I", "Arytenoid cartilage", "+1.5", "")],
    "External part of thyro-arytenoid muscle": [("O", "Thyroid cartilage", 1.5, "F8"), ("I", "Arytenoid cartilage", 1.5, "")],
    "Transverse arytenoid muscle": [("O", "Arytenoid cartilage.l", 2, ""), ("I", "Arytenoid cartilage.r", 2, "")],
    # Eye and face
    "Superior rectus muscle": [("O", "Sphenoid bone", 2.5, "B8")],
    "Inferior rectus muscle": [("O", "Sphenoid bone", 2.5, "B8")],
    "Medial rectus muscle": [("O", "Sphenoid bone", 2.5, "B8")],
    "Lateral rectus muscle": [("O", "Sphenoid bone", 2.5, "B8")],
    "Superior oblique muscle": [("O", "Sphenoid bone", 2.5, "B8")],
    "Levator palpebrae superioris": [("O", "Sphenoid bone", 2.5, "B8")],
    "Inferior oblique muscle": [("O", "Maxilla", 2.5, "M10")],
    "Orbital part of orbicularis oculi": [("O", "Frontal bone", 2, "M12")],
    "Corrugator supercilii": [("O", "Frontal bone", 2, "M10")],
    "Nasalis muscle": [("O", "Maxilla", 2, "D12")],
    # Under the skull
    "Longus capitis muscle": spine("O", "C3", "C6", 2.5, "side"),
    "Longus colli muscle": [*spine("I", "C1", "C4", 2, ""), *spine("O", "C5", "T3", 2, "")],
    "Obliquus superior capitis muscle": [("O", ATLAS, 2, "")],
    "Rectus lateralis capitis muscle": [("O", ATLAS, 2, "")],
    "Scalenus posterior muscle": [*spine("O", "C6", "C7", 2.5, "side"), ("I", "Second rib", 2.5, "")],
    "Splenius capitis muscle": [*spine("O", "C7", "T3", 3, "spine"), ("I", "Temporal bone", 6, ""), ("I", "Occipital bone", 4, "")],
    "Splenius colli muscle": spine("O", "T3", "T6", 3, "spine"),
    # Back
    "Longissimus capitis muscle": [*spine("O", "C4", "T4", 3, "side"), ("I", "Temporal bone", 3, "")],
    "Longissimus colli muscle": [*spine("I", "C2", "C6", 3, "side"), *spine("O", "T1", "T5", 3, "side")],
    "Iliocostalis colli muscle": [*spine("I", "C5", "C6", 3, "side"), *ribs("O", 3, 6, 2.5)],
    "Spinalis colli muscle": [*spine("I", "C2", "C4", 2, "spine"), *spine("O", "C6", "T2", 2, "spine")],
    "Spinalis capitis muscle": spine("O", "C7", "T1", 3, ""),
    "Semispinalis colli muscle": [*spine("I", "C2", "C5", 3, "spine"), *spine("O", "T1", "T6", 3, "side")],
    "Semispinalis thoracis muscle": [*spine("I", "C6", "T4", 3, "spine"), *spine("O", "T6", "T10", 3, "side")],
    "Multifidus colli muscle": [*spine("I", "C2", "C5", 2, "spine"), *spine("O", "C4", "C7", 2, "side")],
    "Multifidus thoracis muscle": [*spine("I", "C7", "T10", 2, "spine"), *spine("O", "T1", "T12", 2, "side")],
    "Multifidus lumborum muscle": [*spine("I", "T11", "L4", 2, "spine"), *spine("O", "L1", "L5", 2, "side")],
    "Rotatores": [*spine("I", "T1", "T11", 2, "spine"), *spine("O", "T2", "T12", 2, "side")],
    "Interspinales colli muscles": [*spine("I", "C2", "C7", 2, "spine down"), *spine("O", "C3", "T1", 2, "spine up")],
    "Interspinales thoracis muscles": [*spine("I", "T1", "T2", 2, "spine down"), *spine("O", "T2", "T3", 2, "spine up")],
    "Interspinales lumborum muscles": [*spine("I", "L1", "L4", 2, "spine down"), *spine("O", "L2", "L5", 2, "spine up")],
    "Ventral parts of lateral intertransversarii lumborum muscles": [*spine("I", "L1", "L4", 2, "side down"), *spine("O", "L2", "L5", 2, "side up")],
    "Levatores breves costarum": spine("O", "C7", "T11", 2.5, "side"),
    "Serratus posterior superior muscle": spine("O", "C7", "T3", 3, "spine"),
    "Serratus posterior inferior muscle": spine("O", "T11", "L2", 3, "spine"),
    # Trunk
    "External intercostal muscles": [*ribs("O", 1, 11, 1.5, "down"), *ribs("I", 2, 12, 1.5, "up")],
    "Transversus thoracis muscle": cartilages("I", 2, 6, 2.5),
    "Diaphragm": [("O", "Xiphoid process", 3, ""), *((k, f"{b}.{s}", r, o) for s in "lr" for k, b, r, o in cartilages("O", 7, 9, 2))],
    "External abdominal oblique muscle": ribs("O", 9, 12, 1.5),
    "Transversus abdominis muscle": cartilages("O", 7, 10, 2),
    "Rectus abdominis muscle": [("O", "Hip bone", 3, ""), *cartilages("I", 6, 7, 2)],
    "Pyramidalis muscle": [("O", "Hip bone", 3, "")],
    "Quadratus lumborum muscle": [("O", "Hip bone", 4, ""), ("I", "Twelfth rib", 3, ""), *spine("I", "L1", "L4", 4, "side")],
    # Pelvic floor
    "Pubococcygeus muscle": [("I", "Coccyx", 3, "")],
    "Iliococcygeus muscle": [("I", "Coccyx", 3, "")],
    "Coccygeus muscle": [("O", "Hip bone", 3, ""), ("I", "Sacrum", 2, ""), ("I", "Coccyx", 2, "")],
    "Pubo-analis muscle": [("O", "Hip bone", 2.5, "")],
    # The female body's pelvic floor comes from another model, with its own parts
    "Pubovisceral muscle": [("O", "Hip bone", 3, ""), ("I", "Coccyx", 3, "")],
    "Puborectalis": [("O", "Hip bone.l", 3, ""), ("O", "Hip bone.r", 3, "")],
}
