import yfinance as yf
import pandas as pd
from sqlalchemy import create_engine, Column, String, Float
from sqlalchemy.orm import sessionmaker, declarative_base
import requests
import os

# Database setup
DATABASE_URL = "sqlite:///stocks.db"
Base = declarative_base()

class Stock(Base):
    __tablename__ = 'stocks'
    symbol = Column(String, primary_key=True)
    longName = Column(String)
    sector = Column(String)
    industry = Column(String)
    currentPrice = Column(Float)
    marketCap = Column(Float)
    trailingPE = Column(Float)
    returnOnEquity = Column(Float)
    fiftyTwoWeekHigh = Column(Float)
    fiftyTwoWeekLow = Column(Float)
    forwardPE = Column(Float)
    dividendYield = Column(Float)
    earningsGrowth = Column(Float)
    beta = Column(Float)
    volume = Column(Float)
    averageVolume = Column(Float)
    fiftyDayAverage = Column(Float)
    twoHundredDayAverage = Column(Float)

# Function to download S&P 500 symbols
def download_sp500_symbols(url="https://en.wikipedia.org/wiki/List_of_S%26P_500_companies", filename="sp500_symbols.csv"):
    try:
        tables = pd.read_html(url)
        sp500_table = tables[0] # Assuming the first table contains the S&P 500 list
        symbols = sp500_table['Symbol'].tolist()
        # Clean up symbols (e.g., remove dots for BRK.B)
        symbols = [s.replace('.', '-') for s in symbols]
        pd.DataFrame(symbols, columns=['Symbol']).to_csv(filename, index=False)
        print(f"Downloaded {len(symbols)} S&P 500 symbols to {filename}")
        return symbols
    except Exception as e:
        print(f"Error downloading S&P 500 symbols: {e}")
        # Fallback to a small hardcoded list if download fails
        return ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA']

# Main ingestion function
def ingest_stock_data():
    engine = create_engine(DATABASE_URL)
    Base.metadata.create_all(engine) # Create table if it doesn't exist
    Session = sessionmaker(bind=engine)
    session = Session()

    # Download or load S&P 500 symbols
    sp500_symbols_file = "sp500_symbols.csv"
    if not os.path.exists(sp500_symbols_file):
        symbols = download_sp500_symbols()
    else:
        try:
            symbols = pd.read_csv(sp500_symbols_file)['Symbol'].tolist()
            print(f"Loaded {len(symbols)} symbols from {sp500_symbols_file}")
        except Exception as e:
            print(f"Error loading symbols from CSV: {e}. Attempting download.")
            symbols = download_sp500_symbols()

    if not symbols:
        print("No symbols to ingest. Exiting.")
        return

    for symbol in symbols:
        try:
            ticker = yf.Ticker(symbol)
            info = ticker.info

            # Prepare data for insertion/update
            stock_data = {
                'symbol': info.get('symbol'),
                'longName': info.get('longName'),
                'sector': info.get('sector'),
                'industry': info.get('industry'),
                'currentPrice': info.get('currentPrice'),
                'marketCap': info.get('marketCap'),
                'trailingPE': info.get('trailingPE'),
                'returnOnEquity': info.get('returnOnEquity'),
                'fiftyTwoWeekHigh': info.get('fiftyTwoWeekHigh'),
                'fiftyTwoWeekLow': info.get('fiftyTwoWeekLow'),
                'forwardPE': info.get('forwardPE'),
                'dividendYield': info.get('dividendYield'),
                'earningsGrowth': info.get('earningsGrowth'),
                'beta': info.get('beta'),
                'volume': info.get('volume'),
                'averageVolume': info.get('averageVolume'),
                'fiftyDayAverage': info.get('fiftyDayAverage'),
                'twoHundredDayAverage': info.get('twoHundredDayAverage'),
            }

            # Check if stock exists, then update or add
            existing_stock = session.query(Stock).filter_by(symbol=symbol).first()
            if existing_stock:
                for key, value in stock_data.items():
                    setattr(existing_stock, key, value)
                print(f"Updated {symbol}")
            else:
                session.add(Stock(**stock_data))
                print(f"Added {symbol}")
            session.commit()

        except Exception as e:
            session.rollback()
            print(f"Error ingesting data for {symbol}: {e}")
            continue
    session.close()
    print("Data ingestion complete.")

if __name__ == '__main__':
    ingest_stock_data()
