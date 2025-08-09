from flask import Flask, jsonify, request
import yfinance as yf
from flask_cors import CORS
from sqlalchemy import create_engine, Column, String, Float, asc, desc
from sqlalchemy.orm import sessionmaker, declarative_base

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

# Database setup (must match ingest_data.py)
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

engine = create_engine(DATABASE_URL)
Session = sessionmaker(bind=engine)

@app.route('/stock/<symbol>')
def get_stock_info(symbol):
    session = Session()
    stock = session.query(Stock).filter_by(symbol=symbol).first()
    session.close()
    if stock:
        # Convert SQLAlchemy object to dictionary
        stock_info = {
            'symbol': stock.symbol,
            'longName': stock.longName,
            'sector': stock.sector,
            'industry': stock.industry,
            'currentPrice': stock.currentPrice,
            'marketCap': stock.marketCap,
            'trailingPE': stock.trailingPE,
            'returnOnEquity': stock.returnOnEquity,
            'fiftyTwoWeekHigh': stock.fiftyTwoWeekHigh,
            'fiftyTwoWeekLow': stock.fiftyTwoWeekLow,
            'forwardPE': stock.forwardPE,
            'dividendYield': stock.dividendYield,
            'earningsGrowth': stock.earningsGrowth,
            'beta': stock.beta,
            'volume': stock.volume,
            'averageVolume': stock.averageVolume,
            'fiftyDayAverage': stock.fiftyDayAverage,
            'twoHundredDayAverage': stock.twoHundredDayAverage,
        }
        return jsonify(stock_info)
    return jsonify({'error': 'Stock not found'}), 404

@app.route('/stocks')
def get_all_stocks():
    session = Session()
    all_stocks = session.query(Stock.symbol).all()
    session.close()
    symbols = [stock[0] for stock in all_stocks]
    return jsonify(symbols)

@app.route('/filter_stocks')
def filter_stocks():
    session = Session()
    query = session.query(Stock)

    # Define filterable/sortable metrics and their corresponding columns
    filterable_metrics = {
        'earningsGrowth': Stock.earningsGrowth,
        'currentPrice': Stock.currentPrice,
        'marketCap': Stock.marketCap,
        'trailingPE': Stock.trailingPE,
        'returnOnEquity': Stock.returnOnEquity,
        'dividendYield': Stock.dividendYield,
        'beta': Stock.beta,
        'fiftyDayAverage': Stock.fiftyDayAverage,
        'twoHundredDayAverage': Stock.twoHundredDayAverage,
        'volume': Stock.volume,
        'averageVolume': Stock.averageVolume,
    }

    # Apply filters
    for metric, column in filterable_metrics.items():
        filter_active = request.args.get(f'filter_{metric}_active', 'false').lower() == 'true'

        if filter_active:
            condition = request.args.get(f'{metric}_condition')
            value1 = request.args.get(f'{metric}_value1', type=float)
            value2 = request.args.get(f'{metric}_value2', type=float)

            if condition == 'greater_than' and value1 is not None:
                query = query.filter(column >= value1)
            elif condition == 'less_than' and value1 is not None:
                query = query.filter(column <= value1)
            elif condition == 'between' and value1 is not None and value2 is not None:
                query = query.filter(column >= value1, column <= value2)

    # Apply sorting
    sort_by = request.args.get('sort_by')
    sort_order = request.args.get('sort_order', 'asc') # default to ascending

    if sort_by and sort_by in filterable_metrics: # Ensure sort_by is a valid metric
        sort_column = filterable_metrics[sort_by]
        if sort_order == 'desc':
            query = query.order_by(desc(sort_column))
        else:
            query = query.order_by(asc(sort_column))

    filtered_results = []
    for stock in query.all():
        filtered_results.append({
            'symbol': stock.symbol,
            'longName': stock.longName,
            'currentPrice': stock.currentPrice,
            'trailingPE': stock.trailingPE,
            'returnOnEquity': stock.returnOnEquity,
            'earningsGrowth': stock.earningsGrowth,
            'fiftyDayAverage': stock.fiftyDayAverage,
            'twoHundredDayAverage': stock.twoHundredDayAverage,
            'volume': stock.volume,
            'averageVolume': stock.averageVolume,
        })
    session.close()
    return jsonify(filtered_results)

@app.route('/history/<symbol>/<period>')
def get_stock_history(symbol, period):
    try:
        ticker = yf.Ticker(symbol)
        data = ticker.history(period=period)

        labels = data.index.strftime('%Y-%m-%d').tolist()
        close_prices = data['Close'].tolist()

        chart_data = {
            'labels': labels,
            'datasets': [
                {
                    'label': 'Close Price',
                    'data': close_prices,
                    'borderColor': 'rgb(75, 192, 192)',
                    'backgroundColor': 'rgba(75, 192, 192, 0.5)',
                    'tension': 0.1,
                },
            ],
        }

        return jsonify(chart_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/hello')
def hello():
    return jsonify({'message': 'Hello from Flask backend!'})

if __name__ == '__main__':
    app.run(debug=True, port=5000)