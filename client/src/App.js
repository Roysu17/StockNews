import React, { useEffect, useState } from 'react';
import './App.css';

function App() {
  const [popularSymbols, setPopularSymbols] = useState([]);
  const [filteredSymbols, setFilteredSymbols] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStockInfo, setSelectedStockInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch popular symbols on component mount
  useEffect(() => {
    const fetchPopularSymbols = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/stocks');
        const data = await response.json();
        if (response.ok) {
          setPopularSymbols(data);
          setFilteredSymbols(data); // Initially, filtered list is the full list
        } else {
          setError(data.error || 'Unknown error fetching popular symbols');
        }
      } catch (err) {
        setError('Failed to fetch popular symbols from backend');
        console.error('Error fetching popular symbols:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPopularSymbols();
  }, []);

  // Handle search input change
  const handleSearchChange = (event) => {
    const term = event.target.value.toUpperCase();
    setSearchTerm(term);
    const filtered = popularSymbols.filter(symbol =>
      symbol.includes(term)
    );
    setFilteredSymbols(filtered);
  };

  // Handle stock selection (from list or search)
  const handleStockSelect = async (symbol) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://127.0.0.1:5000/stock/${symbol}`);
      const data = await response.json();

      if (response.ok) {
        setSelectedStockInfo(data);
      } else {
        setError(data.error || 'Unknown error fetching stock info');
      }
    } catch (err) {
      setError('Failed to fetch stock info from backend');
      console.error('Error fetching stock info:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && popularSymbols.length === 0) {
    return <div className="App">Loading popular symbols...</div>;
  }

  if (error) {
    return <div className="App">Error: {error}</div>;
  }

  return (
    <div className="App">
      <header className="App-header">
        {/* Removed <img src={logo} className="App-logo" alt="logo" /> */}
        <h1>Stock Information</h1>

        {/* Search Functionality */}
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="Search stock symbol (e.g., AAPL)"
            value={searchTerm}
            onChange={handleSearchChange}
            style={{ padding: '10px', fontSize: '16px', width: '300px' }}
          />
          <button
            onClick={() => handleStockSelect(searchTerm)}
            disabled={!searchTerm}
            style={{ padding: '10px 15px', fontSize: '16px', marginLeft: '10px' }}
          >
            Search
          </button>
        </div>

        {/* Display Popular Symbols */}
        <div style={{ marginBottom: '20px' }}>
          <h2>Popular Symbols</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            {filteredSymbols.map(symbol => (
              <button
                key={symbol}
                onClick={() => handleStockSelect(symbol)}
                style={{ padding: '8px 12px', fontSize: '14px', cursor: 'pointer' }}
              >
                {symbol}
              </button>
            ))}
          </div>
        </div>

        {/* Display Selected Stock Info */}
        {selectedStockInfo && (
          <div style={{ marginTop: '30px', borderTop: '1px solid #ccc', paddingTop: '20px' }}>
            <h2>{selectedStockInfo.longName} ({selectedStockInfo.symbol})</h2>
            <p>Current Price: ${selectedStockInfo.currentPrice}</p>
            <p>Sector: {selectedStockInfo.sector}</p>
            <p>Industry: {selectedStockInfo.industry}</p>
            <p>PE Ratio: {selectedStockInfo.trailingPE ? selectedStockInfo.trailingPE.toFixed(2) : 'N/A'}</p>
            <p>ROE: {selectedStockInfo.returnOnEquity ? (selectedStockInfo.returnOnEquity * 100).toFixed(2) + '%' : 'N/A'}</p>
            <p>52 Week High: ${selectedStockInfo.fiftyTwoWeekHigh}</p>
            <p>52 Week Low: ${selectedStockInfo.fiftyTwoWeekLow}</p>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;
