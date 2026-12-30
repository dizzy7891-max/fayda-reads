# Format fayda-library-v6
Exemple **structurel uniquement** : remplace chaque valeur d'exemple par les données de ton édition, ne publie pas les placeholders. Les positions sont entières et positives. Les parents sont définis avant les enfants ; parent_key null pour une racine. Types : volume, chapter, letter, section, surah, stage, appendix, part.

```json
{
  "format": "fayda-library-v6",
  "sections": [
    {
      "key": "tome-1",
      "parent_key": null,
      "kind": "volume",
      "title": "[titre vérifié]",
      "title_ar": "",
      "position": 1,
      "source_reference": "[édition, page]"
    },
    {
      "key": "rubrique-1",
      "parent_key": "tome-1",
      "kind": "section",
      "title": "[titre vérifié]",
      "title_ar": "",
      "position": 1,
      "source_reference": "[édition, page]"
    }
  ],
  "texts": [
    {
      "section_key": "rubrique-1",
      "position": 1,
      "source_reference": "[édition, page]",
      "poem": {
        "id": "[identifiant source stable et unique]",
        "title_ar": "[titre arabe original]",
        "verses": [
          {
            "id": "v-1",
            "position": 1,
            "arabic": "[texte arabe original vérifié]",
            "transliteration": null,
            "translations": {"fr": null, "en": null}
          }
        ]
      }
    }
  ]
}
```
