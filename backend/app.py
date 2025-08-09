from flask import Flask, jsonify
import yfinance as yf
from flask_cors import CORS

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

# Hardcoded list of popular stock symbols for demonstration
# In a real application, this might come from a database or another API
POPULAR_SYMBOLS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NVDA', 'JPM', 'V', 'PG', 'KO']

@app.route('/stock/<symbol>')
def get_stock_info(symbol):
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        # Extract relevant information
        stock_info = {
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
        }
        return jsonify(stock_info)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/stocks')
def get_popular_stocks():
    return jsonify(POPULAR_SYMBOLS)

@app.route('/hello')
def hello():
    return jsonify({'message': 'Hello from Flask backend!'})

if __name__ == '__main__':
    app.run(debug=True, port=5000)