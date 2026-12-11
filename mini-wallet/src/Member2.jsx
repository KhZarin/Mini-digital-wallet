import { useState, useEffect, useCallback } from "react";
import "./Member2.css";

const API = "http://localhost:5000/api/wallet";
const CURRENT_USER_ID = 1;

function Member2() {
  const [amount, setAmount] = useState("");
  const [balance, setBalance] = useState(null);

  const [transactions, setTransactions] = useState([]);

  const [type, setType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const headers = {
    "Content-Type": "application/json",
    "x-user-id": String(CURRENT_USER_ID)
  };

  // ADD MONEY
  const handleAddMoney = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    const value = Number(amount);

    if (!amount || !Number.isFinite(value)) {
      setError("Please enter a valid amount.");
      return;
    }

    if (value < 10 || value > 10000) {
      setError("Amount must be between 10 and 10,000 BDT.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
      setError("Maximum 2 decimal places allowed.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API}/add`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          amount: value
        })
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || "Money addition failed."
        );
      }

      const data = result.data || result;

      if (data.balance !== undefined) {
        setBalance(data.balance);
      }

      setMessage("Money added successfully!");
      setAmount("");

      await loadTransactions(1, {
        type,
        fromDate,
        toDate
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // FETCH TRANSACTIONS
  const loadTransactions = useCallback(
    async (currentPage = 1, filters = {}) => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();

        params.append("page", currentPage);

        if (filters.type) {
          params.append("type", filters.type);
        }

        if (filters.fromDate) {
          params.append("fromDate", filters.fromDate);
        }

        if (filters.toDate) {
          params.append("toDate", filters.toDate);
        }

        const response = await fetch(
          `${API}/transactions?${params.toString()}`,
          {
            method: "GET",
            headers
          }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || "Failed to load transactions."
          );
        }

        const data = result.data || result;

        const rows = Array.isArray(data)
          ? data
          : data.transactions ||
            data.rows ||
            data.items ||
            [];

        setTransactions(rows);

        const pagination =
          data.pagination ||
          result.pagination ||
          {};

        setTotalPages(
          pagination.totalPages ||
          pagination.total_pages ||
          data.totalPages ||
          1
        );

        setPage(currentPage);

        if (data.balance !== undefined) {
          setBalance(data.balance);
        }

      } catch (err) {
        setError(err.message);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // INITIAL LOAD
  useEffect(() => {
    loadTransactions(1);
  }, [loadTransactions]);

  // APPLY FILTER
  const handleFilter = () => {
    if (
      fromDate &&
      toDate &&
      fromDate > toDate
    ) {
      setError("From date cannot be after To date.");
      return;
    }

    loadTransactions(1, {
      type,
      fromDate,
      toDate
    });
  };

  // RESET FILTER
  const resetFilter = () => {
    setType("");
    setFromDate("");
    setToDate("");
    setError("");

    loadTransactions(1, {
      type: "",
      fromDate: "",
      toDate: ""
    });
  };

  // DISPLAY TRANSACTION TYPE
  const getDisplayType = (item) => {
    const value = String(
      item.displayType ||
      item.display_type ||
      item.type ||
      ""
    ).toLowerCase();

    if (value === "add" || value === "added") {
      return "Added";
    }

    if (value === "received" || value === "receive") {
      return "Received";
    }

    if (value === "sent" || value === "send") {
      const receiverId = Number(
        item.to_user ?? item.toUser
      );

      return receiverId === CURRENT_USER_ID
        ? "Received"
        : "Sent";
    }

    return item.displayType || item.type || "-";
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleString();
  };

  return (
    <div className="member2-container">

      <h1>Mini Digital Wallet</h1>

      {/* ADD MONEY SECTION */}

      <section className="wallet-card">

        <h2>Add Money</h2>

        <div className="balance-box">

          <p>Available Balance</p>

          <h3>
            ৳
            {balance !== null
              ? Number(balance).toFixed(2)
              : "Loading..."}
          </h3>

        </div>

        <form onSubmit={handleAddMoney}>

          <label>Enter Amount (BDT)</label>

          <input
            type="number"
            placeholder="Enter amount"
            min="10"
            max="10000"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading}
          >
            {loading ? "Processing..." : "Add Money"}
          </button>

        </form>

        {message && (
          <p className="success-message">
            {message}
          </p>
        )}

        {error && (
          <p className="error-message">
            {error}
          </p>
        )}

        <p className="limit-info">
          Minimum: ৳10
          <br />
          Maximum per transaction: ৳10,000
          <br />
          Daily Add Limit: ৳20,000
        </p>

      </section>

      {/* STATEMENT SECTION */}

      <section className="statement-card">

        <h2>Transaction Statement</h2>

        {/* FILTERS */}

        <div className="filter-section">

          <div>
            <label>Transaction Type</label>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">
                All Transactions
              </option>

              <option value="Added">
                Added
              </option>

              <option value="Sent">
                Sent
              </option>

              <option value="Received">
                Received
              </option>

            </select>
          </div>

          <div>
            <label>From Date</label>

            <input
              type="date"
              value={fromDate}
              onChange={(e) =>
                setFromDate(e.target.value)
              }
            />
          </div>

          <div>
            <label>To Date</label>

            <input
              type="date"
              value={toDate}
              onChange={(e) =>
                setToDate(e.target.value)
              }
            />
          </div>

          <button
            onClick={handleFilter}
            disabled={loading}
          >
            Apply Filter
          </button>

          <button
            onClick={resetFilter}
            disabled={loading}
          >
            Reset
          </button>

        </div>

        {/* ERROR */}

        {error && (
          <p className="error-message">
            {error}
          </p>
        )}

        {/* TRANSACTION TABLE */}

        <div className="table-container">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Fee</th>
                <th>Details</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="6">
                    Loading transactions...
                  </td>
                </tr>

              ) : transactions.length > 0 ? (

                transactions.map((item) => (

                  <tr key={item.id}>

                    <td>{item.id}</td>

                    <td>
                      {getDisplayType(item)}
                    </td>

                    <td>
                      ৳
                      {Number(item.amount || 0).toFixed(2)}
                    </td>

                    <td>
                      ৳
                      {Number(item.fee || 0).toFixed(2)}
                    </td>

                    <td>
                      {item.note ||
                        item.from_name ||
                        item.to_name ||
                        "-"}
                    </td>

                    <td>
                      {formatDate(
                        item.created_at || item.createdAt
                      )}
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td colSpan="6">
                    No transactions found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        {/* PAGINATION */}

        <div className="pagination">

          <button
            disabled={page <= 1 || loading}
            onClick={() =>
              loadTransactions(page - 1, {
                type,
                fromDate,
                toDate
              })
            }
          >
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages || loading}
            onClick={() =>
              loadTransactions(page + 1, {
                type,
                fromDate,
                toDate
              })
            }
          >
            Next
          </button>

        </div>

      </section>

    </div>
  );
}

export default Member2;