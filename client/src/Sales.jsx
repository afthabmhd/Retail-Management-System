import React, { useEffect, useRef, useState } from 'react'
import { getInventory, postSale } from './utils/api'
import { useAuth } from './auth'
import { useToast } from './ToastContext'
import CheckoutModal from './components/shared/CheckoutModal'
import EmptyState from './components/shared/EmptyState'
import SearchInput from './components/shared/SearchInput'
import PageHeader from './components/shared/PageHeader'
import TopBar from './components/shared/TopBar'
import Garment from './components/shared/Garment'
import { money } from './utils/format'
import { fly, shake, useListMotion } from './utils/motion'

export default function Sales(){
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(false)
  const [cart, setCart] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [category, setCategory] = useState('All')
  const [showCheckout, setShowCheckout] = useState(false)
  const auth = useAuth()
  const toast = useToast()
  const cartRef = useRef(null)
  const jumpRef = useRef(null)
  const linesRef = useListMotion({ exits: true })
  const categoryRef = useRef(category)
  // only for a change of category: typing in the search box should feel instant
  const productsRef = useListMotion({ changes: () => categoryRef.current !== category })
  useEffect(() => { categoryRef.current = category }, [category])

  useEffect(()=>{ loadStock() },[])

  // Load what's on sale, and bring anything already in the cart up to date with it
  async function loadStock(){
    setLoading(true)
    try{
      const stock = await getInventory({ location: 'Store' })
      setInventory(stock)
      setCart(prev => prev.flatMap(line => {
        const item = stock.find(i => i.SKU === line.SKU)
        return item && item.Count > 0 ? [{ ...line, price: item.Price, quantity: Math.min(line.quantity, item.Count) }] : []
      }))
    }catch(e){
      toast.showError('Failed to load products')
    }finally{ setLoading(false) }
  }

  const query = searchTerm.trim().toLowerCase()
  const categories = ['All', ...new Set(inventory.map(item => item.Category))]
  const products = inventory.filter(item =>
    (category === 'All' || item.Category === category) &&
    (!query || [item.SKU, item.ItemName, item.Category].some(v => v.toLowerCase().includes(query)))
  )
  const stockOf = sku => inventory.find(item => item.SKU === sku)?.Count ?? 0

  function addToCart(item, tile){
    const inCart = cart.find(p => p.SKU === item.SKU)?.quantity || 0
    if (inCart >= item.Count) {
      toast.showError(`Only ${item.Count} of ${item.ItemName} in stock`)
      shake(tile)
      return
    }
    // to the cart, or to the bar that stands in for it on a small screen
    requestAnimationFrame(() => {
      const jump = jumpRef.current?.offsetHeight ? jumpRef.current : null
      fly(tile.querySelector('.garment'), jump || cartRef.current?.querySelector('h2'))
    })
    setCart(prev=>{
      const existing = prev.find(p=>p.SKU === item.SKU)
      if (existing) return prev.map(p=>p.SKU === item.SKU ? { ...p, quantity: p.quantity + 1 } : p)
      return [{ SKU: item.SKU, ItemName: item.ItemName, price: item.Price, quantity: 1, Category: item.Category }, ...prev]
    })
  }

  function changeQty(sku, qty){
    if (qty <= 0) {
      removeFromCart(sku)
      return
    }
    const stock = stockOf(sku)
    if (qty > stock) toast.showError(`Only ${stock} in stock`)
    setCart(prev=>prev.map(p=>p.SKU === sku ? { ...p, quantity: Math.min(qty, stock) } : p))
  }

  function removeFromCart(sku){
    setCart(prev => prev.filter(p => p.SKU !== sku))
  }

  async function completeSale(checkout){
    try{
      await postSale({
        items: cart.map(({ SKU, quantity }) => ({ SKU, quantity })),
        customerId: checkout.customerId,
        pointsApplied: checkout.pointsApplied,
        paymentMethod: checkout.paymentMethod,
        expectedTotal: checkout.total,
      })
      toast.showSuccess(`Sale completed: ${money(checkout.total)}`)
      setCart([])
      setShowCheckout(false)
      loadStock()
    }catch(e){
      toast.showError('Sale failed: ' + e.message)
      if (e.status === 409 || e.status === 400) loadStock() // prices or stock moved on
      throw e // Re-throw so checkout modal can handle it
    }
  }

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="shell">
      <TopBar switchTo={auth.user?.role === 'Admin' ? { to: '/admin', label: 'Back to dashboard', icon: 'bx-bar-chart-square' } : undefined} />
      <PageHeader title="Point of sale" description={`Selling as ${auth.user?.name || 'Unknown'}`} />

      <div className="pos">
        <section aria-label="Products">
          <SearchInput large autoFocus value={searchTerm} onChange={setSearchTerm} placeholder="Search products" />

          <div className="chips" role="group" aria-label="Filter by category">
            {categories.map(name => (
              <button type="button" key={name} className="chip" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
            ))}
          </div>

          {!loading && products.length === 0 && (
            <EmptyState title="No products found">{query ? 'Check the spelling or try another category.' : 'Store stock will appear here.'}</EmptyState>
          )}
          <div className="products" ref={productsRef}>
            {products.map(item => {
              const inCart = cart.find(p => p.SKU === item.SKU)?.quantity
              return (
                <button type="button" key={item.SKU} className="product" onClick={e => addToCart(item, e.currentTarget)} disabled={item.Count <= 0}>
                  <Garment of={`${item.SKU} ${item.ItemName}`} />
                  <span className="product-name">{item.ItemName}</span>
                  <span className="sku">{item.SKU}</span>
                  <span className="product-foot">
                    <span className="product-price">{money(item.Price)}</span>
                    <span className={`product-stock ${item.Count < 10 ? 'low' : ''}`}>{item.Count > 0 ? `${item.Count} left` : 'Out of stock'}</span>
                  </span>
                  {inCart && <span key={inCart} className="product-qty"><span className="sr-only">In cart: </span>{inCart}</span>}
                </button>
              )
            })}
          </div>
        </section>

        <aside className="panel cart" ref={cartRef} aria-label="Cart">
          <div className="panel-head">
            <h2>Cart</h2>
            {totalItems > 0 && <span className="muted">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>}
          </div>

          {cart.length === 0 ? (
            <EmptyState icon="bx-cart" title="Cart is empty">Tap a product to add it.</EmptyState>
          ) : (
            <>
              <ul className="cart-lines" ref={linesRef}>
                {cart.map(item => (
                  <li key={item.SKU} className="cart-line">
                    <div>
                      <div className="strong">{item.ItemName}</div>
                      <div className="muted">{money(item.price)} each</div>
                    </div>
                    <button type="button" className="btn btn-remove btn-icon btn-sm" onClick={() => removeFromCart(item.SKU)} title="Remove" aria-label={`Remove ${item.ItemName}`}>
                      <i className="bx bx-trash" aria-hidden="true"></i>
                    </button>
                    <div className="stepper">
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => changeQty(item.SKU, item.quantity - 1)} aria-label={`One fewer ${item.ItemName}`}>
                        <i className="bx bx-minus" aria-hidden="true"></i>
                      </button>
                      <input
                        type="number"
                        min="1"
                        aria-label={`Quantity of ${item.ItemName}`}
                        value={item.quantity}
                        onChange={e => changeQty(item.SKU, parseInt(e.target.value) || 1)}
                      />
                      <button type="button" className="btn btn-ghost btn-icon" onClick={() => changeQty(item.SKU, item.quantity + 1)} aria-label={`One more ${item.ItemName}`}>
                        <i className="bx bx-plus" aria-hidden="true"></i>
                      </button>
                    </div>
                    <div className="line-total">{money(item.price * item.quantity)}</div>
                  </li>
                ))}
              </ul>
              <div className="cart-foot">
                <div className="sum">
                  <span>Subtotal</span>
                  <span className="sum-total">{money(cartTotal)}</span>
                </div>
                <button type="button" className="btn btn-lg btn-block" onClick={() => setShowCheckout(true)}>Check out</button>
              </div>
            </>
          )}
        </aside>
      </div>

      {cart.length > 0 && !showCheckout && (
        <button type="button" ref={jumpRef} className="btn btn-lg cart-jump" onClick={() => cartRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>
          <span>View cart ({totalItems})</span>
          <span>{money(cartTotal)}</span>
        </button>
      )}

      {showCheckout && (
        <CheckoutModal
          cart={cart}
          onClose={() => setShowCheckout(false)}
          onConfirm={completeSale}
        />
      )}
    </div>
  )
}
