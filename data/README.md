# Data

Data files are **not** stored in git. Each teammate downloads them:

```bash
kaggle datasets download -d razanihababdellatif/smart-city-digital-twin-ecosystem-dataset -p data/raw --unzip
```

- `raw/`: original Kaggle files. Never edit these.
- `processed/`: cleaned or merged outputs created by our code.

Record the dataset's tables and the important columns here once the EDA is done.
