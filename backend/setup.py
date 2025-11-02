from setuptools import setup, find_packages

setup(
    name="system-health-backend",
    version="0.1.0",
    packages=find_packages(),
    install_requires=[
        "fastapi==0.111.0",
        "uvicorn[standard]==0.30.1",
        "aiosqlite==0.20.0",
        "SQLAlchemy[asyncio]==2.0.32",
        "sqlmodel==0.0.21",
        "celery==5.3.6",
        "redis==5.0.7",
        "python-dotenv==1.0.1",
        "alembic==1.13.2",
    ],
)
