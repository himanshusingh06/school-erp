from app.database import engine
from app import models
from seed import seed_data

print("Dropping all tables...")
models.Base.metadata.drop_all(bind=engine)
print("Creating all tables...")
models.Base.metadata.create_all(bind=engine)
print("Seeding base data...")
seed_data()
