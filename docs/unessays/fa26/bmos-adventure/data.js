const DATA = {
  "model": { "temperature": 0.25, "learningRate": 0.4, "startSpread": 0.3 },
  "senses": ["red", "round", "shiny", "small"],
  "items": [
    { "id": "straw",   "name": "Strawberry",          "ripe": true,  "places": ["training", "market", "orchard"], "features": { "red": 0.95, "round": 0.5,  "shiny": 0.7, "small": 0.8 } },
    { "id": "gstraw",  "name": "Unripe strawberry",   "ripe": false, "places": ["training"],                     "features": { "red": 0.1,  "round": 0.5,  "shiny": 0.6, "small": 0.8 } },
    { "id": "cherry",  "name": "Cherries",            "ripe": true,  "places": ["training", "market", "orchard"], "features": { "red": 0.9,  "round": 0.95, "shiny": 0.8, "small": 0.9 } },
    { "id": "gcherry", "name": "Unripe cherries",     "ripe": false, "places": ["training", "orchard"],           "features": { "red": 0.1,  "round": 0.95, "shiny": 0.7, "small": 0.9 } },
    { "id": "tomato",  "name": "Tomato",              "ripe": true,  "places": ["training", "market"],            "features": { "red": 0.9,  "round": 0.9,  "shiny": 0.7, "small": 0.4 } },
    { "id": "gtomato", "name": "Unripe tomato",       "ripe": false, "places": ["training"],                     "features": { "red": 0.1,  "round": 0.9,  "shiny": 0.6, "small": 0.4 } },
    { "id": "rasp",    "name": "Raspberries",         "ripe": true,  "places": ["training", "market", "orchard"], "features": { "red": 0.9,  "round": 0.6,  "shiny": 0.4, "small": 0.9 } },
    { "id": "grasp",   "name": "Unripe raspberries",  "ripe": false, "places": ["training"],                     "features": { "red": 0.2,  "round": 0.6,  "shiny": 0.4, "small": 0.9 } },
    { "id": "pepper",  "name": "Bell pepper",         "ripe": true,  "places": ["training", "market"],            "features": { "red": 0.9,  "round": 0.6,  "shiny": 0.9, "small": 0.2 } },
    { "id": "gpepper", "name": "Unripe bell pepper",  "ripe": false, "places": ["training"],                     "features": { "red": 0.1,  "round": 0.6,  "shiny": 0.9, "small": 0.2 } },
    { "id": "chili",   "name": "Chili",               "ripe": true,  "places": ["training", "market"],            "features": { "red": 0.95, "round": 0.1,  "shiny": 0.8, "small": 0.7 } },
    { "id": "gchili",  "name": "Unripe chili",        "ripe": false, "places": ["training"],                     "features": { "red": 0.1,  "round": 0.1,  "shiny": 0.7, "small": 0.7 } },

    { "id": "plastic", "name": "Plastic apple",       "ripe": false, "fake": true, "places": ["market"],          "features": { "red": 1,    "round": 1,    "shiny": 1,   "small": 0.3 } },
    { "id": "plum",    "name": "Plum",                "ripe": true,  "places": ["market", "orchard"],             "features": { "red": 0.8,  "round": 0.9,  "shiny": 0.6, "small": 0.5 } },
    { "id": "banana",  "name": "Banana",              "ripe": true,  "places": ["market"],                        "features": { "red": 0.05, "round": 0.1,  "shiny": 0.3, "small": 0.2 } },
    { "id": "orange",  "name": "Orange",              "ripe": true,  "places": ["market"],                        "features": { "red": 0.2,  "round": 0.95, "shiny": 0.5, "small": 0.4 } },
    { "id": "peach",   "name": "Peach",               "ripe": true,  "places": ["market", "orchard"],             "features": { "red": 0.6,  "round": 0.95, "shiny": 0.3, "small": 0.4 } },
    { "id": "blue",    "name": "Blueberries",         "ripe": true,  "places": ["market"],                        "features": { "red": 0.1,  "round": 0.95, "shiny": 0.4, "small": 1 } },

    { "id": "apple",   "name": "Apple",               "ripe": true,  "places": ["orchard"],                       "features": { "red": 0.85, "round": 0.9,  "shiny": 0.6, "small": 0.3 } },
    { "id": "gapple",  "name": "Unripe apple",        "ripe": false, "places": ["orchard"],                       "features": { "red": 0.1,  "round": 0.9,  "shiny": 0.5, "small": 0.3 } },
    { "id": "gplum",   "name": "Unripe plum",         "ripe": false, "places": ["orchard"],                       "features": { "red": 0.15, "round": 0.9,  "shiny": 0.5, "small": 0.5 } },
    { "id": "gpeach",  "name": "Unripe peach",        "ripe": false, "places": ["orchard"],                       "features": { "red": 0.1,  "round": 0.95, "shiny": 0.3, "small": 0.4 } },

    { "id": "holly",   "name": "Holly berries",       "ripe": false, "poison": true, "places": ["woods"],         "features": { "red": 1,    "round": 0.6,  "shiny": 0.3,  "small": 1 } },
    { "id": "shade",   "name": "Nightshade berries",  "ripe": false, "poison": true, "places": ["woods"],         "features": { "red": 0.95, "round": 0.6,  "shiny": 0.35, "small": 1 } },
    { "id": "wstraw",  "name": "Wild strawberries",   "ripe": true,  "places": ["woods"],                         "features": { "red": 0.7,  "round": 0.5,  "shiny": 0.5,  "small": 0.7 } },
    { "id": "blackR",  "name": "Ripe blackberries",   "ripe": true,  "places": ["woods"],                         "features": { "red": 0.1,  "round": 0.7,  "shiny": 0.6, "small": 0.8 } },
    { "id": "blackU",  "name": "Unripe blackberries", "ripe": false, "places": ["woods"],                         "features": { "red": 0.85, "round": 0.7,  "shiny": 0.5, "small": 0.8 } },
    { "id": "elder",   "name": "Elderberries",        "ripe": true,  "places": ["woods"],                         "features": { "red": 0.15, "round": 1,    "shiny": 0.5, "small": 1 } }
  ]
}
