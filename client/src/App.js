import React, { useEffect, useState, useRef } from 'react';
import './App.css';

function App() {
  const [allSymbols, setAllSymbols] = useState([]); 
  const [filteredSymbols, setFilteredSymbols] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStockInfo, setSelectedStockInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [highlightedSymbol, setHighlightedSymbol] = useState(null); 

  // Filter states for advanced filtering
  const [filters, setFilters] = useState({
    earningsGrowth: { active: false, condition: 'greater_than', value1: '', value2: '' },
    currentPrice: { active: false, condition: 'greater_than', value1: '', value2: '' },
    marketCap: { active: false, condition: 'greater_than', value1: '', value2: '' },
    trailingPE: { active: false, condition: 'greater_than', value1: '', value2: '' },
    returnOnEquity: { active: false, condition: 'greater_than', value1: '', value2: '' },
    dividendYield: { active: false, condition: 'greater_than', value1: '', value2: '' },
    beta: { active: false, condition: 'greater_than', value1: '', value2: '' },
    fiftyDayAverage: { active: false, condition: 'greater_than', value1: '', value2: '' },
    twoHundredDayAverage: { active: false, condition: 'greater_than', value1: '', value2: '' },
    volume: { active: false, condition: 'greater_than', value1: '', value2: '' },
    averageVolume: { active: false, condition: 'greater_than', value1: '', value2: '' },
  });
  const [filteredStocks, setFilteredStocks] = useState([]);

  // Sorting states
  const [sortBy, setSortBy] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'

  // Ref for scrolling to stock details
  const stockDetailsRef = useRef(null);

  // Fetch all symbols on component mount
  useEffect(() => {
    const fetchAllSymbols = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/stocks');
        const data = await response.json();
        if (response.ok) {
          setAllSymbols(data);
          setFilteredSymbols(data); // Initially, filtered list is the full list
        } else {
          setError(data.error || 'Unknown error fetching all symbols');
        }
      } catch (err) {
        setError('Failed to fetch all symbols from backend');
        console.error('Error fetching all symbols:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllSymbols();
  }, []);

  // Effect to scroll to stock details when selectedStockInfo changes
  useEffect(() => {
    if (selectedStockInfo && stockDetailsRef.current) {
      stockDetailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedStockInfo]);

  // Handle search input change
  const handleSearchChange = (event) => {
    const term = event.target.value.toUpperCase();
    setSearchTerm(term);
    const filtered = allSymbols.filter(symbol => 
      symbol.includes(term)
    );
    setFilteredSymbols(filtered);
  };

  // Handle stock selection (from list or search)
  const handleStockSelect = async (symbol) => {
    setLoading(true);
    setError(null);
    setSelectedStockInfo(null); // Clear previous stock info
    setHighlightedSymbol(symbol); // Set symbol for highlighting

    try {
      // Fetch stock info
      const stockInfoResponse = await fetch(`http://127.0.0.1:5000/stock/${symbol}`);
      const stockInfoData = await stockInfoResponse.json();

      if (stockInfoResponse.ok) {
        setSelectedStockInfo(stockInfoData);
      } else {
        setError(stockInfoData.error || 'Unknown error fetching stock info');
      }

    } catch (err) {
      setError('Failed to fetch data from backend');
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle filter change for a specific metric
  const handleFilterChange = (metric, field, value) => {
    setFilters(prevFilters => ({
      ...prevFilters,
      [metric]: { ...prevFilters[metric], [field]: value },
    }));
  };

  // Handle sorting change
  const handleSortChange = (metric) => {
    if (sortBy === metric) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(metric);
      setSortOrder('asc');
    }
  };

  // Handle apply filters (now includes sorting)
  const handleApplyFilters = async () => {
    setLoading(true);
    setError(null);
    setFilteredStocks([]); // Clear previous filtered results

    let queryParams = '';
    for (const metric in filters) {
      if (filters[metric].active) {
        queryParams += `filter_${metric}_active=true&`;
        queryParams += `${metric}_condition=${filters[metric].condition}&`;
        if (filters[metric].value1 !== '') {
          queryParams += `${metric}_value1=${filters[metric].value1}&`;
        }
        if (filters[metric].condition === 'between' && filters[metric].value2 !== '') {
          queryParams += `${metric}_value2=${filters[metric].value2}&`;
        }
      }
    }

    // Add sorting parameters
    if (sortBy) {
      queryParams += `sort_by=${sortBy}&`;
      queryParams += `sort_order=${sortOrder}&`;
    }

    // Remove trailing '&' if any
    if (queryParams.endsWith('&')) {
      queryParams = queryParams.slice(0, -1);
    }

    try {
      const response = await fetch(`http://127.0.0.1:5000/filter_stocks?${queryParams}`);
      const data = await response.json();

      if (response.ok) {
        setFilteredStocks(data);
      } else {
        setError(data.error || 'Unknown error applying filters');
      }
    } catch (err) {
      setError('Failed to apply filters');
      console.error('Error applying filters:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && allSymbols.length === 0) {
    return <div className="App">Loading all symbols...</div>;
  }

  if (error) {
    return <div className="App">Error: {error}</div>;
  }

  const filterMetrics = [
    { label: 'Earnings Growth', name: 'earningsGrowth', type: 'number' },
    { label: 'Current Price', name: 'currentPrice', type: 'number' },
    { label: 'Market Cap', name: 'marketCap', type: 'number' },
    { label: 'P/E Ratio (Trailing)', name: 'trailingPE', type: 'number' },
    { label: 'Return on Equity (ROE)', name: 'returnOnEquity', type: 'number' },
    { label: 'Dividend Yield', name: 'dividendYield', type: 'number' },
    { label: 'Beta', name: 'beta', type: 'number' },
    { label: '50 Day Average', name: 'fiftyDayAverage', type: 'number' },
    { label: '200 Day Average', name: 'twoHundredDayAverage', type: 'number' },
    { label: 'Volume', name: 'volume', type: 'number' },
    { label: 'Average Volume', name: 'averageVolume', type: 'number' },
  ];

  // Map table headers to their corresponding backend metric names for sorting
  const tableHeaders = [
    { label: 'Symbol', name: 'symbol' },
    { label: 'Name', name: 'longName' },
    { label: 'Price', name: 'currentPrice' },
    { label: 'PE Ratio', name: 'trailingPE' },
    { label: 'ROE', name: 'returnOnEquity' },
    { label: 'Earnings Growth', name: 'earningsGrowth' },
    { label: '50 Day Avg', name: 'fiftyDayAverage' },
    { label: '200 Day Avg', name: 'twoHundredDayAverage' },
    { label: 'Volume', name: 'volume' },
  ];

  return (
    <div className="App">
      <header className="App-header">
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

        {/* Advanced Filter Functionality */}
        <div style={{ marginBottom: '20px', border: '1px solid #ccc', padding: '15px', borderRadius: '8px', width: '90%', margin: '0 auto' }}>
          <h2>Advanced Filters</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '15px' }}>
            {filterMetrics.map(metric => (
              <div key={metric.name} style={{ border: '1px solid #444', padding: '10px', borderRadius: '5px', textAlign: 'left' }}>
                <label style={{ display: 'flex', alignItems: 'center', marginBottom: '5px' }}>
                  <input
                    type="checkbox"
                    checked={filters[metric.name].active}
                    onChange={(e) => handleFilterChange(metric.name, 'active', e.target.checked)}
                    style={{ marginRight: '8px' }}
                  />
                  <strong>{metric.label}</strong>
                </label>
                {filters[metric.name].active && (
                  <div style={{ marginLeft: '20px' }}>
                    <select
                      value={filters[metric.name].condition}
                      onChange={(e) => handleFilterChange(metric.name, 'condition', e.target.value)}
                      style={{ padding: '5px', marginRight: '10px' }}
                    >
                      <option value="greater_than">Greater Than</option>
                      <option value="less_than">Less Than</option>
                      <option value="between">Between</option>
                    </select>
                    <input
                      type={metric.type}
                      step="0.01"
                      value={filters[metric.name].value1}
                      onChange={(e) => handleFilterChange(metric.name, 'value1', e.target.value)}
                      style={{ padding: '5px', width: filters[metric.name].condition === 'between' ? '80px' : '120px' }}
                    />
                    {filters[metric.name].condition === 'between' && (
                      <>
                        <span style={{ margin: '0 5px' }}>and</span>
                        <input
                          type={metric.type}
                          step="0.01"
                          value={filters[metric.name].value2}
                          onChange={(e) => handleFilterChange(metric.name, 'value2', e.target.value)}
                          style={{ padding: '5px', width: '80px' }}
                        />
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button onClick={handleApplyFilters} style={{ padding: '10px 15px', fontSize: '16px', marginTop: '20px' }}>
            Apply Filters
          </button>
        </div>

        {/* Display Filtered Stocks in Table Format */}
        {filteredStocks.length > 0 && (
          <div style={{ marginBottom: '20px', width: '90%', margin: '0 auto' }}>
            <h2>Filtered Results</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
              <thead>
                <tr style={{ backgroundColor: '#333', color: 'white' }}>
                  {tableHeaders.map(header => (
                    <th 
                      key={header.name} 
                      onClick={() => handleSortChange(header.name)} 
                      style={{
                        padding: '10px', 
                        border: '1px solid #555', 
                        textAlign: header.name === 'symbol' || header.name === 'longName' ? 'left' : 'right',
                        cursor: header.name !== 'symbol' && header.name !== 'longName' ? 'pointer' : 'default',
                      }}
                    >
                      {header.label}
                      {sortBy === header.name && (
                        <span>{sortOrder === 'asc' ? ' ▲' : ' ▼'}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredStocks.map(stock => (
                  <tr
                    key={stock.symbol}
                    onClick={() => handleStockSelect(stock.symbol)}
                    style={{
                      cursor: 'pointer',
                      borderBottom: '1px solid #444',
                      backgroundColor: stock.symbol === highlightedSymbol ? '#555' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'left' }}>{stock.symbol}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'left' }}>{stock.longName}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>${stock.currentPrice ? stock.currentPrice.toFixed(2) : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>{stock.trailingPE ? stock.trailingPE.toFixed(2) : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>{stock.returnOnEquity ? (stock.returnOnEquity * 100).toFixed(2) + '%' : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>{stock.earningsGrowth ? (stock.earningsGrowth * 100).toFixed(2) + '%' : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>${stock.fiftyDayAverage ? stock.fiftyDayAverage.toFixed(2) : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>${stock.twoHundredDayAverage ? stock.twoHundredDayAverage.toFixed(2) : 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #555', textAlign: 'right' }}>{stock.volume ? stock.volume.toLocaleString() : 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Display All Symbols (only if no filters applied and no search term) */}
        {filteredStocks.length === 0 && searchTerm === '' && (
          <div style={{ marginBottom: '20px' }}>
            <h2>All Symbols</h2>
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
        )}

        {/* Display Selected Stock Info */}
        <div ref={stockDetailsRef} style={{ marginTop: '30px', borderTop: '1px solid #ccc', paddingTop: '20px' }}>
          {selectedStockInfo && (
            <>
              <h2>{selectedStockInfo.longName} ({selectedStockInfo.symbol})</h2>
              <p>Current Price: ${selectedStockInfo.currentPrice}</p>
              <p>Sector: {selectedStockInfo.sector}</p>
              <p>Industry: {selectedStockInfo.industry}</p>
              <p>PE Ratio (Trailing): {selectedStockInfo.trailingPE ? selectedStockInfo.trailingPE.toFixed(2) : 'N/A'}</p>
              <p>PE Ratio (Forward): {selectedStockInfo.forwardPE ? selectedStockInfo.forwardPE.toFixed(2) : 'N/A'}</p>
              <p>ROE: {selectedStockInfo.returnOnEquity ? (selectedStockInfo.returnOnEquity * 100).toFixed(2) + '%' : 'N/A'}</p>
              <p>Earnings Growth: {selectedStockInfo.earningsGrowth ? (selectedStockInfo.earningsGrowth * 100).toFixed(2) + '%' : 'N/A'}</p>
              <p>Dividend Yield: {selectedStockInfo.dividendYield ? (selectedStockInfo.dividendYield * 100).toFixed(2) + '%' : 'N/A'}</p>
              <p>Beta: {selectedStockInfo.beta ? selectedStockInfo.beta.toFixed(2) : 'N/A'}</p>
              <p>Volume: {selectedStockInfo.volume ? selectedStockInfo.volume.toLocaleString() : 'N/A'}</p>
              <p>Average Volume: {selectedStockInfo.averageVolume ? selectedStockInfo.averageVolume.toLocaleString() : 'N/A'}</p>
              <p>50 Day Average: ${selectedStockInfo.fiftyDayAverage ? selectedStockInfo.fiftyDayAverage.toFixed(2) : 'N/A'}</p>
              <p>200 Day Average: ${selectedStockInfo.twoHundredDayAverage ? selectedStockInfo.twoHundredDayAverage.toFixed(2) : 'N/A'}</p>
              <p>52 Week High: ${selectedStockInfo.fiftyTwoWeekHigh}</p>
              <p>52 Week Low: ${selectedStockInfo.fiftyTwoWeekLow}</p>
            </>
          )}
        </div>
      </header>
    </div>
  );
}

export default App;
