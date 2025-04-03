import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Store, 
  Settings, 
  DollarSign, 
  Coins, 
  FileText, 
  QrCode,
  Upload,
  Percent,
  Plus,
  Trash,
  Send,
  ShoppingBag,
  ArrowRight
} from "lucide-react";
import { useLocation } from "wouter";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Interface for store settings
interface StoreSettings {
  name: string;
  description: string;
  logo: string;
  address: string;
  currency: "USD" | "DOGE";
  exchangeRate: number;
  isManualRate?: boolean;
}

// Interface for a product/item in the store
interface StoreItem {
  id: string;
  name: string;
  description: string;
  price: number;
  discountPercent: number;
  quantity: number;
}

// Interface for an invoice
interface Invoice {
  id: string;
  customerAddress: string;
  items: StoreItem[];
  total: number;
  timestamp: string;
  status: "pending" | "paid" | "expired";
  notes: string;
  currency: "USD" | "DOGE";
}

// Function to fetch current DOGE to USD exchange rate from our backend
async function fetchCurrentExchangeRate(): Promise<number> {
  try {
    // Use our backend proxy endpoint to avoid CORS issues
    const response = await fetch("/api/exchange-rate/doge");
    const data = await response.json();
    
    if (data && data.rate) {
      console.log(`Exchange rate fetched (source: ${data.source}): $${data.rate}`);
      return data.rate;
    }
    
    throw new Error("Invalid response from exchange rate API");
  } catch (error) {
    console.error("Error fetching exchange rate:", error);
    return 0.12; // Fallback default rate
  }
}

// Default exchange rate as fallback
const DEFAULT_EXCHANGE_RATE = 0.12; // 1 DOGE = $0.12 USD

export default function Shop() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("shop");
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({
    name: "My Dogecoin Store",
    description: "A store that accepts Dogecoin payments",
    logo: "",
    address: "",
    currency: "USD",
    exchangeRate: DEFAULT_EXCHANGE_RATE,
  });
  const [items, setItems] = useState<StoreItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [newItem, setNewItem] = useState<StoreItem>({
    id: crypto.randomUUID(),
    name: "",
    description: "",
    price: 0,
    discountPercent: 0,
    quantity: 1,
  });
  const [showAddItem, setShowAddItem] = useState(false);
  const [createInvoice, setCreateInvoice] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [customerAddress, setCustomerAddress] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isRateManual, setIsRateManual] = useState(false);
  const [isRateLoading, setIsRateLoading] = useState(false);
  
  const { toast } = useToast();

  // Load store data from localStorage on component mount
  useEffect(() => {
    const savedStoreSettings = localStorage.getItem("store_settings");
    const savedItems = localStorage.getItem("store_items");
    const savedInvoices = localStorage.getItem("store_invoices");

    if (savedStoreSettings) {
      try {
        const settings = JSON.parse(savedStoreSettings);
        setStoreSettings(settings);
        
        // Check if the rate is manually set
        if (settings.isManualRate) {
          setIsRateManual(true);
        }
      } catch (e) {
        console.error("Error parsing store settings:", e);
      }
    }

    if (savedItems) {
      try {
        setItems(JSON.parse(savedItems));
      } catch (e) {
        console.error("Error parsing store items:", e);
      }
    }

    if (savedInvoices) {
      try {
        setInvoices(JSON.parse(savedInvoices));
      } catch (e) {
        console.error("Error parsing store invoices:", e);
      }
    }
  }, []);
  
  // Listen for settings changes
  useEffect(() => {
    // Function to handle storage changes (when settings are updated)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'doge_settings') {
        // If we have global settings, check if we need to update our exchange rate
        const globalSettings = e.newValue ? JSON.parse(e.newValue) : null;
        if (globalSettings && !isRateManual) {
          // Update to the global manual rate if manual override is enabled
          if (globalSettings.manualRateOverride && globalSettings.manualExchangeRate) {
            const globalRate = parseFloat(globalSettings.manualExchangeRate);
            if (!isNaN(globalRate) && globalRate > 0) {
              setStoreSettings(prev => ({
                ...prev,
                exchangeRate: globalRate
              }));
              console.log(`Exchange rate updated from global settings: $${globalRate}`);
              toast({
                title: "Exchange rate updated",
                description: `Using manual setting: $${globalRate.toFixed(5)}`,
              });
            }
          }
        }
      }
    };
    
    // Add event listener for storage changes
    window.addEventListener('storage', handleStorageChange);
    
    // Clean up event listener on component unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [isRateManual, toast]);

  // Fetch the current exchange rate from API if not manually set
  useEffect(() => {
    async function updateExchangeRate() {
      if (!isRateManual) {
        setIsRateLoading(true);
        try {
          // Check if we have global settings with manual override
          const savedSettings = localStorage.getItem("doge_settings");
          if (savedSettings) {
            const globalSettings = JSON.parse(savedSettings);
            if (globalSettings.manualRateOverride && globalSettings.manualExchangeRate) {
              const globalRate = parseFloat(globalSettings.manualExchangeRate);
              if (!isNaN(globalRate) && globalRate > 0) {
                setStoreSettings(prev => ({
                  ...prev,
                  exchangeRate: globalRate,
                  isManualRate: false
                }));
                console.log(`Exchange rate updated from global settings: $${globalRate}`);
                toast({
                  title: "Exchange rate updated",
                  description: `Using global settings: $${globalRate.toFixed(5)}`,
                });
                setIsRateLoading(false);
                return;
              }
            }
          }
          
          // If no global override, fetch from API
          const rate = await fetchCurrentExchangeRate();
          if (rate > 0) {
            setStoreSettings(prev => ({
              ...prev,
              exchangeRate: rate,
              isManualRate: false
            }));
            console.log(`Exchange rate updated: ${rate}`);
            toast({
              title: "Exchange rate updated",
              description: `Current DOGE/USD rate: $${rate.toFixed(5)}`,
            });
          }
        } catch (error) {
          console.error("Failed to update exchange rate:", error);
          toast({
            title: "Exchange rate update failed",
            description: "Using default rate. You can set it manually in settings.",
            variant: "destructive"
          });
        } finally {
          setIsRateLoading(false);
        }
      }
    }
    
    updateExchangeRate();
    
    // Get update frequency from global settings or use default (3 minutes)
    let updateInterval = 3 * 60 * 1000; // Default: 3 minutes
    
    try {
      const savedSettings = localStorage.getItem("doge_settings");
      if (savedSettings) {
        const globalSettings = JSON.parse(savedSettings);
        if (globalSettings.exchangeUpdateFrequency) {
          updateInterval = parseInt(globalSettings.exchangeUpdateFrequency, 10);
        }
      }
    } catch (error) {
      console.error("Error reading update frequency:", error);
    }
    
    // Update rate at the configured interval if not manual
    const interval = setInterval(() => {
      if (!isRateManual) {
        updateExchangeRate();
      }
    }, updateInterval);
    
    return () => clearInterval(interval);
  }, [isRateManual, toast]);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("store_settings", JSON.stringify(storeSettings));
  }, [storeSettings]);

  // Save items to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("store_items", JSON.stringify(items));
  }, [items]);

  // Save invoices to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("store_invoices", JSON.stringify(invoices));
  }, [invoices]);

  // Handle store settings update
  const handleStoreSettingsUpdate = () => {
    toast({
      title: "Store settings updated",
      description: "Your store settings have been saved",
    });
  };

  // Handle new item addition
  const handleAddItem = () => {
    if (!newItem.name || newItem.price <= 0) {
      toast({
        title: "Validation error",
        description: "Item name and price are required",
        variant: "destructive",
      });
      return;
    }

    setItems([...items, { ...newItem, id: crypto.randomUUID() }]);
    setNewItem({
      id: crypto.randomUUID(),
      name: "",
      description: "",
      price: 0,
      discountPercent: 0,
      quantity: 1,
    });
    setShowAddItem(false);
    
    toast({
      title: "Item added",
      description: `${newItem.name} has been added to your store`,
    });
  };

  // Handle item removal
  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
    toast({
      title: "Item removed",
      description: "The item has been removed from your store",
    });
  };

  // Handle invoice creation
  const handleCreateInvoice = () => {
    if (selectedItems.length === 0 || !customerAddress) {
      toast({
        title: "Validation error",
        description: "Please select at least one item and enter a customer address",
        variant: "destructive",
      });
      return;
    }

    // Create list of selected items with quantity and calculate total
    const invoiceItems = items.filter(item => 
      selectedItems.includes(item.id)
    );
    
    const total = invoiceItems.reduce((sum, item) => {
      const discountedPrice = item.price * (1 - (item.discountPercent / 100));
      return sum + (discountedPrice * item.quantity);
    }, 0);

    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      customerAddress,
      items: invoiceItems,
      total,
      timestamp: new Date().toISOString(),
      status: "pending",
      notes: invoiceNotes,
      currency: storeSettings.currency,
    };

    setInvoices([...invoices, newInvoice]);
    setSelectedItems([]);
    setCustomerAddress("");
    setInvoiceNotes("");
    setCreateInvoice(false);

    toast({
      title: "Invoice created",
      description: "The invoice has been created and sent to the customer",
    });
  };

  // Convert price between USD and DOGE
  const convertPrice = (price: number, from: "USD" | "DOGE", to: "USD" | "DOGE"): number => {
    if (from === to) return price;
    
    // Convert USD to DOGE
    if (from === "USD" && to === "DOGE") {
      return price / storeSettings.exchangeRate;
    }
    
    // Convert DOGE to USD
    return price * storeSettings.exchangeRate;
  };

  // Format price with currency symbol
  const formatPrice = (price: number, currency: "USD" | "DOGE"): string => {
    return currency === "USD" 
      ? `$${price.toFixed(2)}` 
      : `${price.toFixed(2)} DOGE`;
  };

  // Handle file upload for store logo
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setLogoPreview(result);
      setStoreSettings({
        ...storeSettings,
        logo: result
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="container py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2 stable-gold-glow">
          <Store className="h-8 w-8 text-amber-500 doge-glow" />
          Dogecoin Store Management
        </h1>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate("/")}
          className="flex items-center border-[#E6C388] dark:border-primary doge-button-glow"
        >
          <ArrowRight className="h-4 w-4 mr-1 rotate-180" />
          Back
        </Button>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="shop">
            <ShoppingBag className="h-4 w-4 mr-2 doge-glow" />
            Store
          </TabsTrigger>
          <TabsTrigger value="invoices">
            <FileText className="h-4 w-4 mr-2 doge-glow" />
            Invoices
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-2 doge-glow" />
            Settings
          </TabsTrigger>
        </TabsList>
        
        {/* Store Items Tab */}
        <TabsContent value="shop" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle>{storeSettings.name}</CardTitle>
                  <CardDescription>
                    Manage your inventory and create payment invoices
                  </CardDescription>
                </div>
                
                <div className="flex items-center gap-2">
                  <Label className="text-sm font-medium mr-2">View prices in:</Label>
                  <div className="flex rounded-md overflow-hidden">
                    <Button 
                      variant={storeSettings.currency === "USD" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setStoreSettings({...storeSettings, currency: "USD"})}
                      className={storeSettings.currency === "USD" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""}
                    >
                      <DollarSign className="h-4 w-4 mr-1 doge-glow" />
                      USD
                    </Button>
                    <Button 
                      variant={storeSettings.currency === "DOGE" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setStoreSettings({...storeSettings, currency: "DOGE"})}
                      className={storeSettings.currency === "DOGE" ? "bg-gradient-to-r from-amber-500 to-orange-500" : ""}
                    >
                      <Coins className="h-4 w-4 mr-1 doge-glow" />
                      DOGE
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Item List */}
              {items.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No items in your store yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Add products or services to start selling.
                  </p>
                  <Button 
                    onClick={() => setShowAddItem(true)}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 doge-button-glow"
                  >
                    <Plus className="h-4 w-4 mr-2 doge-glow" />
                    Add First Item
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Store Items</h3>
                    <Button 
                      onClick={() => setShowAddItem(true)} 
                      variant="outline"
                      size="sm"
                      className="doge-button-glow"
                    >
                      <Plus className="h-4 w-4 mr-2 doge-glow" />
                      Add Item
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {items.map(item => (
                      <Card key={item.id} className="overflow-hidden">
                        <div className="flex flex-col h-full">
                          <CardHeader className="pb-2">
                            <div className="flex justify-between">
                              <CardTitle className="text-base">{item.name}</CardTitle>
                              {item.discountPercent > 0 && (
                                <Badge variant="destructive">
                                  {item.discountPercent}% OFF
                                </Badge>
                              )}
                            </div>
                            <CardDescription className="line-clamp-2">{item.description}</CardDescription>
                          </CardHeader>
                          <CardContent className="py-2 grow">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl font-bold">
                                {formatPrice(
                                  item.discountPercent > 0 
                                    ? item.price * (1 - (item.discountPercent / 100)) 
                                    : item.price, 
                                  storeSettings.currency
                                )}
                              </span>
                              {item.discountPercent > 0 && (
                                <span className="text-sm text-muted-foreground line-through">
                                  {formatPrice(item.price, storeSettings.currency)}
                                </span>
                              )}
                            </div>
                            
                            {/* Show equivalent price in the other currency */}
                            <div className="text-xs text-muted-foreground mt-1">
                              {storeSettings.currency === "USD" ? (
                                <span>
                                  ≈ {formatPrice(
                                    convertPrice(
                                      item.discountPercent > 0 
                                        ? item.price * (1 - (item.discountPercent / 100)) 
                                        : item.price,
                                      "USD", 
                                      "DOGE"
                                    ), 
                                    "DOGE"
                                  )}
                                </span>
                              ) : (
                                <span>
                                  ≈ {formatPrice(
                                    convertPrice(
                                      item.discountPercent > 0 
                                        ? item.price * (1 - (item.discountPercent / 100)) 
                                        : item.price,
                                      "DOGE", 
                                      "USD"
                                    ), 
                                    "USD"
                                  )}
                                </span>
                              )}
                            </div>
                          </CardContent>
                          <CardFooter className="flex justify-between pt-2 border-t">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleRemoveItem(item.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash className="h-4 w-4 mr-1 doge-glow" />
                              Remove
                            </Button>
                            
                            <Dialog open={createInvoice} onOpenChange={setCreateInvoice}>
                              <DialogTrigger asChild>
                                <Button 
                                  size="sm" 
                                  className="bg-gradient-to-r from-amber-500 to-orange-500"
                                  onClick={() => {
                                    setSelectedItems([item.id]);
                                    setCreateInvoice(true);
                                  }}
                                >
                                  <Send className="h-4 w-4 mr-1 doge-glow" />
                                  Create Invoice
                                </Button>
                              </DialogTrigger>
                            </Dialog>
                          </CardFooter>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Add Item Dialog */}
              <Dialog open={showAddItem} onOpenChange={setShowAddItem}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Item to Store</DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="item-name">Item Name *</Label>
                      <Input 
                        id="item-name" 
                        value={newItem.name}
                        onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                        placeholder="Enter item name"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="item-description">Description</Label>
                      <Textarea 
                        id="item-description" 
                        value={newItem.description}
                        onChange={(e) => setNewItem({...newItem, description: e.target.value})}
                        placeholder="Enter item description"
                        rows={3}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="item-price">
                          Price ({storeSettings.currency}) *
                        </Label>
                        <Input 
                          id="item-price" 
                          type="number"
                          value={newItem.price.toString()}
                          onChange={(e) => setNewItem({...newItem, price: parseFloat(e.target.value) || 0})}
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="item-discount">Discount (%)</Label>
                        <Input 
                          id="item-discount" 
                          type="number"
                          value={newItem.discountPercent.toString()}
                          onChange={(e) => setNewItem({...newItem, discountPercent: parseInt(e.target.value) || 0})}
                          placeholder="0"
                          min="0"
                          max="100"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="item-quantity">Quantity</Label>
                      <Input 
                        id="item-quantity" 
                        type="number"
                        value={newItem.quantity.toString()}
                        onChange={(e) => setNewItem({...newItem, quantity: parseInt(e.target.value) || 1})}
                        placeholder="1"
                        min="1"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowAddItem(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddItem}>
                      Add Item
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Create Invoice Dialog */}
              <Dialog open={createInvoice} onOpenChange={setCreateInvoice}>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Create Payment Invoice</DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="customer-address">Customer Wallet Address *</Label>
                      <div className="flex">
                        <Input 
                          id="customer-address" 
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          placeholder="Enter customer's Dogecoin address"
                          className="flex-1"
                        />
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="icon"
                          className="ml-2"
                          onClick={() => {
                            // Integration with scan page would go here
                            // For now, we'll just simulate it
                            toast({
                              title: "Scan QR Code",
                              description: "This would open the camera to scan a customer's QR code",
                            });
                          }}
                        >
                          <QrCode className="h-4 w-4 doge-glow" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label>Selected Items</Label>
                        <span className="text-xs text-muted-foreground">
                          {selectedItems.length} selected
                        </span>
                      </div>
                      
                      <div className="border rounded-md p-3 max-h-36 overflow-y-auto space-y-2">
                        {items.map(item => (
                          <div 
                            key={item.id} 
                            className="flex items-center space-x-2"
                          >
                            <input 
                              type="checkbox" 
                              id={`item-${item.id}`}
                              checked={selectedItems.includes(item.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems([...selectedItems, item.id]);
                                } else {
                                  setSelectedItems(selectedItems.filter(id => id !== item.id));
                                }
                              }}
                              className="rounded border-gray-300"
                            />
                            <label 
                              htmlFor={`item-${item.id}`} 
                              className="text-sm flex-1 cursor-pointer"
                            >
                              {item.name}
                            </label>
                            <span className="text-sm font-medium">
                              {formatPrice(
                                item.discountPercent > 0 
                                  ? item.price * (1 - (item.discountPercent / 100)) 
                                  : item.price, 
                                storeSettings.currency
                              )}
                            </span>
                          </div>
                        ))}
                        
                        {items.length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-2">
                            No items available
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="invoice-notes">Notes (Optional)</Label>
                      <Textarea 
                        id="invoice-notes" 
                        value={invoiceNotes}
                        onChange={(e) => setInvoiceNotes(e.target.value)}
                        placeholder="Add notes to the invoice"
                        rows={2}
                      />
                    </div>
                    
                    <div className="border-t pt-4">
                      <div className="flex justify-between font-medium">
                        <span>Total Amount:</span>
                        <span>
                          {formatPrice(
                            items
                              .filter(item => selectedItems.includes(item.id))
                              .reduce((sum, item) => {
                                const discountedPrice = item.price * (1 - (item.discountPercent / 100));
                                return sum + discountedPrice;
                              }, 0),
                            storeSettings.currency
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>Equivalent:</span>
                        <span>
                          {storeSettings.currency === "USD" ? (
                            formatPrice(
                              convertPrice(
                                items
                                  .filter(item => selectedItems.includes(item.id))
                                  .reduce((sum, item) => {
                                    const discountedPrice = item.price * (1 - (item.discountPercent / 100));
                                    return sum + discountedPrice;
                                  }, 0),
                                "USD", 
                                "DOGE"
                              ),
                              "DOGE"
                            )
                          ) : (
                            formatPrice(
                              convertPrice(
                                items
                                  .filter(item => selectedItems.includes(item.id))
                                  .reduce((sum, item) => {
                                    const discountedPrice = item.price * (1 - (item.discountPercent / 100));
                                    return sum + discountedPrice;
                                  }, 0),
                                "DOGE", 
                                "USD"
                              ),
                              "USD"
                            )
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setCreateInvoice(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleCreateInvoice}
                      disabled={selectedItems.length === 0 || !customerAddress}
                      className="bg-gradient-to-r from-amber-500 to-orange-500"
                    >
                      <Send className="h-4 w-4 mr-2 doge-glow" />
                      Send Invoice
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoices & Payments</CardTitle>
              <CardDescription>
                Manage and track payment invoices sent to customers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No invoices created yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create invoices for customers to start accepting payments.
                  </p>
                  <Button 
                    onClick={() => {
                      if (items.length === 0) {
                        toast({
                          title: "No items available",
                          description: "Add store items before creating invoices",
                          variant: "destructive",
                        });
                        setActiveTab("shop");
                        return;
                      }
                      setCreateInvoice(true);
                    }}
                    className="bg-gradient-to-r from-amber-500 to-orange-500"
                  >
                    <FileText className="h-4 w-4 mr-2 doge-glow" />
                    Create First Invoice
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Recent Invoices</h3>
                    <Button 
                      onClick={() => {
                        if (items.length === 0) {
                          toast({
                            title: "No items available",
                            description: "Add store items before creating invoices",
                            variant: "destructive",
                          });
                          setActiveTab("shop");
                          return;
                        }
                        setSelectedItems([]);
                        setCustomerAddress("");
                        setInvoiceNotes("");
                        setCreateInvoice(true);
                      }}
                      variant="outline"
                      size="sm"
                      className="doge-button-glow"
                    >
                      <Plus className="h-4 w-4 mr-2 doge-glow" />
                      New Invoice
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    {invoices.map(invoice => (
                      <Card key={invoice.id} className="overflow-hidden">
                        <CardHeader className="pb-2 bg-muted/30">
                          <div className="flex justify-between items-center">
                            <div>
                              <CardTitle className="text-base">
                                Invoice #{invoice.id.slice(0, 8)}
                              </CardTitle>
                              <CardDescription>
                                {new Date(invoice.timestamp).toLocaleString()}
                              </CardDescription>
                            </div>
                            <Badge 
                              variant={
                                invoice.status === "paid" 
                                  ? "default" 
                                  : invoice.status === "expired" 
                                    ? "destructive" 
                                    : "outline"
                              }
                            >
                              {invoice.status.toUpperCase()}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="py-3">
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <p className="text-muted-foreground">Customer:</p>
                                <p className="font-medium truncate">{invoice.customerAddress}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Total Amount:</p>
                                <p className="font-medium">
                                  {formatPrice(invoice.total, invoice.currency)}
                                  <span className="text-xs text-muted-foreground ml-1">
                                    (≈ {formatPrice(
                                      convertPrice(
                                        invoice.total,
                                        invoice.currency,
                                        invoice.currency === "USD" ? "DOGE" : "USD"
                                      ),
                                      invoice.currency === "USD" ? "DOGE" : "USD"
                                    )})
                                  </span>
                                </p>
                              </div>
                            </div>
                            
                            <div className="border-t border-b py-2">
                              <p className="text-sm font-medium mb-1">Items:</p>
                              <ul className="space-y-1">
                                {invoice.items.map(item => (
                                  <li key={item.id} className="text-sm flex justify-between">
                                    <span>{item.name} {item.quantity > 1 ? `(${item.quantity}x)` : ""}</span>
                                    <span>{formatPrice(
                                      item.price * (1 - (item.discountPercent / 100)) * item.quantity,
                                      invoice.currency
                                    )}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            
                            {invoice.notes && (
                              <div className="text-sm">
                                <p className="text-muted-foreground">Notes:</p>
                                <p>{invoice.notes}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-between pt-2 border-t bg-muted/10">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              // In a real app, this would mark the invoice as paid after verification
                              setInvoices(invoices.map(inv => 
                                inv.id === invoice.id 
                                  ? { ...inv, status: inv.status === "paid" ? "pending" : "paid" } 
                                  : inv
                              ));
                            }}
                            className="text-sm"
                          >
                            {invoice.status === "paid" ? "Mark as Unpaid" : "Mark as Paid"}
                          </Button>
                          
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="text-sm"
                            onClick={() => {
                              // In a real app, this would send a reminder or show the payment details
                              toast({
                                title: "Payment Details",
                                description: "This would show payment details or send a reminder to the customer",
                              });
                            }}
                          >
                            View Details
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Store Settings</CardTitle>
              <CardDescription>
                Configure your store details and payment options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="store-name">Store Name</Label>
                  <Input 
                    id="store-name" 
                    value={storeSettings.name}
                    onChange={(e) => setStoreSettings({...storeSettings, name: e.target.value})}
                    placeholder="Enter your store name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="store-description">Store Description</Label>
                  <Textarea 
                    id="store-description" 
                    value={storeSettings.description}
                    onChange={(e) => setStoreSettings({...storeSettings, description: e.target.value})}
                    placeholder="Enter a description for your store"
                    rows={3}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="wallet-address">Store Wallet Address</Label>
                  <Input 
                    id="wallet-address" 
                    value={storeSettings.address}
                    onChange={(e) => setStoreSettings({...storeSettings, address: e.target.value})}
                    placeholder="Enter your Dogecoin wallet address"
                  />
                  <p className="text-xs text-muted-foreground">
                    This is the wallet address where customer payments will be sent
                  </p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="exchange-rate">DOGE to USD Exchange Rate</Label>
                    <div className="flex items-center gap-2">
                      {isRateLoading ? (
                        <div className="text-xs text-muted-foreground animate-pulse">
                          Updating...
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          {isRateManual ? "Manual rate" : "Auto-updated"}
                        </div>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-xs h-7 px-2"
                        disabled={isRateLoading}
                        onClick={async () => {
                          setIsRateLoading(true);
                          try {
                            const rate = await fetchCurrentExchangeRate();
                            if (rate > 0) {
                              setStoreSettings({
                                ...storeSettings,
                                exchangeRate: rate,
                                isManualRate: false
                              });
                              setIsRateManual(false);
                              
                              toast({
                                title: "Exchange Rate Updated",
                                description: `Current rate from sochain.com: 1 DOGE = $${rate.toFixed(5)}`,
                              });
                            }
                          } catch (error) {
                            console.error("Failed to update exchange rate:", error);
                            toast({
                              title: "Failed to update rate",
                              description: "Could not fetch the current rate from sochain.com",
                              variant: "destructive"
                            });
                          } finally {
                            setIsRateLoading(false);
                          }
                        }}
                      >
                        Fetch Current Rate
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Input 
                        id="exchange-rate" 
                        type="number"
                        value={storeSettings.exchangeRate}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value);
                          if (!isNaN(value) && value > 0) {
                            setStoreSettings({
                              ...storeSettings,
                              exchangeRate: value,
                              isManualRate: true
                            });
                            setIsRateManual(true);
                          }
                        }}
                        placeholder="Enter DOGE to USD rate"
                        step="0.00001"
                        disabled={isRateLoading}
                      />
                    </div>
                    <div className="text-sm leading-tight">
                      1 DOGE = ${storeSettings.exchangeRate.toFixed(5)}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="manual-rate"
                      checked={isRateManual}
                      onCheckedChange={(checked) => {
                        setIsRateManual(checked);
                        setStoreSettings({
                          ...storeSettings,
                          isManualRate: checked
                        });
                        
                        if (!checked) {
                          // If switching to auto, fetch current rate
                          fetchCurrentExchangeRate().then(rate => {
                            if (rate > 0) {
                              setStoreSettings(prev => ({
                                ...prev,
                                exchangeRate: rate,
                                isManualRate: false
                              }));
                            }
                          }).catch(console.error);
                        }
                      }}
                    />
                    <Label htmlFor="manual-rate" className="text-sm font-normal">
                      Use manual exchange rate
                    </Label>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    {isRateManual 
                      ? "You are using a manually set exchange rate. Turn off to automatically fetch rates from sochain.com."
                      : "Exchange rate is automatically updated from sochain.com. Toggle the switch to set a manual rate."
                    }
                  </p>
                </div>
                
                <div className="space-y-2 pt-4 border-t">
                  <Label>Store Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="border rounded-md w-20 h-20 flex items-center justify-center overflow-hidden bg-muted">
                      {logoPreview ? (
                        <img 
                          src={logoPreview} 
                          alt="Store Logo" 
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <Store className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <input 
                        type="file" 
                        id="logo-upload" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleLogoUpload} 
                      />
                      <Button 
                        variant="outline" 
                        type="button"
                        onClick={() => document.getElementById('logo-upload')?.click()}
                        className="w-full mb-2"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Logo
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Recommended size: 512x512px. Max 2MB.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={handleStoreSettingsUpdate}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500"
              >
                Save Store Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}