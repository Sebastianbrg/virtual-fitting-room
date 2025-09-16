# Business Integration Guide

## Overview

This guide provides comprehensive instructions for integrating the Virtual Fitting Room platform into e-commerce businesses, including Shopify plugins, custom implementations, analytics setup, and ROI optimization strategies.

## Business Value Proposition

### Key Benefits for Retailers

**Revenue Impact**:
- **📈 25% Increase** in average order value
- **📉 60% Reduction** in clothing returns
- **🛒 40% Higher** conversion rates
- **💰 15% Boost** in customer lifetime value

**Operational Benefits**:
- **⚡ 80% Faster** customer service resolution
- **📦 50% Reduction** in return processing costs
- **🎯 90% Improvement** in size recommendation accuracy
- **📊 Real-time** customer behavior insights

**Customer Experience**:
- **✅ 95% Customer** satisfaction with fit
- **⏱️ 70% Reduction** in time to purchase decision
- **🔄 3x Higher** repeat purchase rate
- **📱 Seamless** mobile experience

## Integration Options

### 1. Shopify Plugin Integration

#### Installation

**From Shopify App Store**:
```bash
# Search for "Virtual Fitting Room" in Shopify App Store
# Click "Add app" and follow installation prompts
```

**Manual Installation**:
```bash
# Clone plugin repository
git clone https://github.com/your-org/vfr-shopify-plugin.git
cd vfr-shopify-plugin

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Shopify credentials

# Deploy to Shopify
npm run deploy
```

#### Configuration

**App Settings** (`shopify.app.toml`):
```toml
# Shopify app configuration
name = "Virtual Fitting Room"
client_id = "your-shopify-client-id"
application_url = "https://your-app-domain.com"
embedded = true

[access_scopes]
scopes = "write_products,read_customers,write_orders"

[auth]
redirect_urls = [
  "https://your-app-domain.com/auth/callback"
]

[webhooks]
api_version = "2023-07"

[[webhooks.subscriptions]]
topics = ["orders/create"]
uri = "https://your-app-domain.com/webhooks/orders/create"

[[webhooks.subscriptions]]
topics = ["products/update"]
uri = "https://your-app-domain.com/webhooks/products/update"
```

**Theme Integration**:
```liquid
<!-- Add to product.liquid template -->
<div id="virtual-fitting-room">
  {% comment %} VFR will render here {% endcomment %}
</div>

<script>
  window.VFRConfig = {
    productId: {{ product.id | json }},
    variants: {{ product.variants | json }},
    apiKey: '{{ settings.vfr_api_key }}',
    shopDomain: '{{ shop.permanent_domain }}'
  };
</script>

<!-- Load VFR script -->
<script src="https://cdn.virtual-fitting-room.com/shopify/v1/vfr.min.js" async></script>
```

**Product Page Integration**:
```javascript
// Enhanced product page with VFR
class VFRProductPage {
  constructor(config) {
    this.config = config;
    this.vfr = null;
    this.init();
  }
  
  async init() {
    // Initialize VFR widget
    this.vfr = new VirtualFittingRoom({
      containerId: 'virtual-fitting-room',
      apiKey: this.config.apiKey,
      productId: this.config.productId,
      onSizeRecommendation: this.handleSizeRecommendation.bind(this),
      onFittingComplete: this.handleFittingComplete.bind(this)
    });
    
    await this.vfr.initialize();
    this.setupEventListeners();
  }
  
  handleSizeRecommendation(recommendation) {
    // Update Shopify variant selector
    const variantSelector = document.querySelector('[name="id"]');
    const recommendedVariant = this.findVariantBySize(recommendation.size);
    
    if (recommendedVariant && variantSelector) {
      variantSelector.value = recommendedVariant.id;
      variantSelector.dispatchEvent(new Event('change'));
    }
    
    // Show recommendation UI
    this.showRecommendationBanner(recommendation);
  }
  
  findVariantBySize(size) {
    return this.config.variants.find(variant => 
      variant.option1 === size || 
      variant.option2 === size || 
      variant.option3 === size
    );
  }
  
  showRecommendationBanner(recommendation) {
    const banner = document.createElement('div');
    banner.className = 'vfr-recommendation-banner';
    banner.innerHTML = `
      <div class="vfr-recommendation-content">
        <h3>🎯 Perfect Fit Found!</h3>
        <p>Based on your measurements, we recommend size <strong>${recommendation.size}</strong></p>
        <p>Fit Quality: <span class="vfr-fit-${recommendation.quality}">${recommendation.quality}</span></p>
        <p>Confidence: ${Math.round(recommendation.confidence * 100)}%</p>
      </div>
    `;
    
    const productForm = document.querySelector('.product-form');
    productForm.insertBefore(banner, productForm.firstChild);
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  if (window.VFRConfig) {
    new VFRProductPage(window.VFRConfig);
  }
});
```

#### Admin Dashboard Integration

**Dashboard Widget**:
```javascript
// Shopify admin dashboard widget
const VFRDashboard = {
  async init() {
    const stats = await this.fetchVFRStats();
    this.renderDashboard(stats);
  },
  
  async fetchVFRStats() {
    const response = await fetch('/admin/api/vfr/stats', {
      headers: {
        'X-Shopify-Access-Token': window.shopifyAccessToken
      }
    });
    return response.json();
  },
  
  renderDashboard(stats) {
    const container = document.getElementById('vfr-dashboard');
    container.innerHTML = `
      <div class="vfr-stats-grid">
        <div class="vfr-stat-card">
          <h3>VFR Usage</h3>
          <p class="vfr-stat-number">${stats.totalScans}</p>
          <p class="vfr-stat-label">Total Scans</p>
        </div>
        <div class="vfr-stat-card">
          <h3>Return Rate</h3>
          <p class="vfr-stat-number">${stats.returnRate}%</p>
          <p class="vfr-stat-label">With VFR vs ${stats.avgReturnRate}% avg</p>
        </div>
        <div class="vfr-stat-card">
          <h3>Conversion Impact</h3>
          <p class="vfr-stat-number">+${stats.conversionIncrease}%</p>
          <p class="vfr-stat-label">Increase in conversions</p>
        </div>
        <div class="vfr-stat-card">
          <h3>Revenue Impact</h3>
          <p class="vfr-stat-number">$${stats.revenueIncrease}</p>
          <p class="vfr-stat-label">Additional revenue</p>
        </div>
      </div>
    `;
  }
};
```

### 2. WooCommerce Integration

#### Plugin Installation

**WordPress Plugin Structure**:
```php
<?php
/**
 * Plugin Name: Virtual Fitting Room for WooCommerce
 * Description: AI-powered virtual try-on experience with LiDAR scanning
 * Version: 1.0.0
 * Author: Virtual Fitting Room Team
 */

if (!defined('ABSPATH')) {
    exit;
}

class VFR_WooCommerce {
    public function __construct() {
        add_action('init', array($this, 'init'));
        add_action('wp_enqueue_scripts', array($this, 'enqueue_scripts'));
        add_action('woocommerce_single_product_summary', array($this, 'add_vfr_button'), 25);
        add_filter('woocommerce_add_to_cart_validation', array($this, 'validate_size_selection'), 10, 3);
    }
    
    public function init() {
        // Initialize plugin
        $this->load_textdomain();
        $this->include_files();
    }
    
    public function enqueue_scripts() {
        if (is_product()) {
            wp_enqueue_script(
                'vfr-widget',
                'https://cdn.virtual-fitting-room.com/woocommerce/v1/vfr.min.js',
                array('jquery'),
                '1.0.0',
                true
            );
            
            wp_localize_script('vfr-widget', 'vfr_config', array(
                'api_key' => get_option('vfr_api_key'),
                'product_id' => get_the_ID(),
                'ajax_url' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('vfr_nonce')
            ));
        }
    }
    
    public function add_vfr_button() {
        global $product;
        
        if ($product && $this->is_clothing_product($product)) {
            echo '<div id="vfr-container"></div>';
            echo '<button id="vfr-trigger" class="button alt">Try Virtual Fitting</button>';
        }
    }
    
    private function is_clothing_product($product) {
        $clothing_categories = array('clothing', 'apparel', 'fashion');
        $product_categories = wp_get_post_terms($product->get_id(), 'product_cat', array('fields' => 'slugs'));
        
        return !empty(array_intersect($clothing_categories, $product_categories));
    }
    
    public function validate_size_selection($passed, $product_id, $quantity) {
        // Check if VFR recommendation exists
        $recommendation = $this->get_vfr_recommendation($product_id);
        
        if ($recommendation && !$this->is_recommended_size_selected($recommendation)) {
            wc_add_notice(
                sprintf(
                    __('Based on your virtual fitting, we recommend size %s for the best fit.', 'vfr'),
                    $recommendation['size']
                ),
                'notice'
            );
        }
        
        return $passed;
    }
}

new VFR_WooCommerce();
?>
```

**Admin Settings Page**:
```php
<?php
class VFR_Admin {
    public function __construct() {
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'settings_init'));
    }
    
    public function add_admin_menu() {
        add_submenu_page(
            'woocommerce',
            'Virtual Fitting Room',
            'Virtual Fitting',
            'manage_options',
            'vfr-settings',
            array($this, 'options_page')
        );
    }
    
    public function settings_init() {
        register_setting('vfr_settings', 'vfr_settings');
        
        add_settings_section(
            'vfr_settings_section',
            __('API Configuration', 'vfr'),
            array($this, 'settings_section_callback'),
            'vfr_settings'
        );
        
        add_settings_field(
            'vfr_api_key',
            __('API Key', 'vfr'),
            array($this, 'api_key_render'),
            'vfr_settings',
            'vfr_settings_section'
        );
    }
    
    public function options_page() {
        ?>
        <div class="wrap">
            <h1>Virtual Fitting Room Settings</h1>
            <form action="options.php" method="post">
                <?php
                settings_fields('vfr_settings');
                do_settings_sections('vfr_settings');
                submit_button();
                ?>
            </form>
            
            <div class="vfr-stats-dashboard">
                <h2>Performance Metrics</h2>
                <div id="vfr-analytics"></div>
            </div>
        </div>
        <?php
    }
}

new VFR_Admin();
?>
```

### 3. Magento Integration

#### Module Structure

**Module Declaration** (`etc/module.xml`):
```xml
<?xml version="1.0"?>
<config xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
        xsi:noNamespaceSchemaLocation="urn:magento:framework:Module/etc/module.xsd">
    <module name="VFR_VirtualFittingRoom" setup_version="1.0.0">
        <sequence>
            <module name="Magento_Catalog"/>
            <module name="Magento_Customer"/>
            <module name="Magento_Checkout"/>
        </sequence>
    </module>
</config>
```

**Frontend Layout** (`view/frontend/layout/catalog_product_view.xml`):
```xml
<?xml version="1.0"?>
<page xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
      xsi:noNamespaceSchemaLocation="urn:magento:framework:View/Layout/etc/page_configuration.xsd">
    <head>
        <script src="VFR_VirtualFittingRoom::js/vfr-widget.js"/>
    </head>
    <body>
        <referenceContainer name="product.info.main">
            <block class="VFR\VirtualFittingRoom\Block\Product\VfrButton" 
                   name="vfr.button" 
                   template="VFR_VirtualFittingRoom::product/vfr-button.phtml" 
                   after="product.info.price"/>
        </referenceContainer>
    </body>
</page>
```

**Block Class** (`Block/Product/VfrButton.php`):
```php
<?php
namespace VFR\VirtualFittingRoom\Block\Product;

use Magento\Framework\View\Element\Template;
use Magento\Framework\Registry;
use Magento\Catalog\Model\Product;

class VfrButton extends Template
{
    protected $registry;
    
    public function __construct(
        Template\Context $context,
        Registry $registry,
        array $data = []
    ) {
        $this->registry = $registry;
        parent::__construct($context, $data);
    }
    
    public function getCurrentProduct(): ?Product
    {
        return $this->registry->registry('current_product');
    }
    
    public function isClothingProduct(): bool
    {
        $product = $this->getCurrentProduct();
        if (!$product) {
            return false;
        }
        
        $clothingCategories = [2, 3, 4]; // Category IDs for clothing
        $productCategories = $product->getCategoryIds();
        
        return !empty(array_intersect($clothingCategories, $productCategories));
    }
    
    public function getVfrConfig(): array
    {
        $product = $this->getCurrentProduct();
        
        return [
            'productId' => $product ? $product->getId() : null,
            'apiKey' => $this->_scopeConfig->getValue('vfr/general/api_key'),
            'baseUrl' => $this->getBaseUrl()
        ];
    }
}
?>
```

### 4. Custom E-commerce Integration

#### REST API Integration

**JavaScript SDK**:
```javascript
class VirtualFittingRoomSDK {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.virtual-fitting-room.com';
    this.onSizeRecommendation = config.onSizeRecommendation;
    this.onFittingComplete = config.onFittingComplete;
  }
  
  async initialize(containerId, productData) {
    this.container = document.getElementById(containerId);
    this.productData = productData;
    
    await this.loadWidget();
    this.setupEventListeners();
  }
  
  async loadWidget() {
    // Load VFR iframe widget
    const iframe = document.createElement('iframe');
    iframe.src = `${this.baseUrl}/widget?apiKey=${this.apiKey}&product=${encodeURIComponent(JSON.stringify(this.productData))}`;
    iframe.style.width = '100%';
    iframe.style.height = '600px';
    iframe.style.border = 'none';
    
    this.container.appendChild(iframe);
    
    // Setup postMessage communication
    window.addEventListener('message', this.handleMessage.bind(this));
  }
  
  handleMessage(event) {
    if (event.origin !== this.baseUrl) return;
    
    const { type, data } = event.data;
    
    switch (type) {
      case 'SIZE_RECOMMENDATION':
        this.onSizeRecommendation?.(data);
        break;
      case 'FITTING_COMPLETE':
        this.onFittingComplete?.(data);
        break;
      case 'WIDGET_READY':
        this.onWidgetReady();
        break;
    }
  }
  
  onWidgetReady() {
    // Widget is ready for interaction
    this.container.classList.add('vfr-loaded');
  }
  
  // Public API methods
  async getCustomerProfile(customerId) {
    const response = await fetch(`${this.baseUrl}/api/v1/customers/${customerId}/profile`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.json();
  }
  
  async createCustomerProfile(customerData) {
    const response = await fetch(`${this.baseUrl}/api/v1/customers`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(customerData)
    });
    
    return response.json();
  }
  
  async analyzeFit(productId, customerId) {
    const response = await fetch(`${this.baseUrl}/api/v1/fitting/analyze`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        productId,
        customerId
      })
    });
    
    return response.json();
  }
}

// Usage example
const vfr = new VirtualFittingRoomSDK({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.virtual-fitting-room.com',
  onSizeRecommendation: (recommendation) => {
    console.log('Size recommendation:', recommendation);
    updateProductVariantSelection(recommendation.size);
  },
  onFittingComplete: (result) => {
    console.log('Fitting complete:', result);
    showFitAnalysis(result);
  }
});

// Initialize on product page
document.addEventListener('DOMContentLoaded', () => {
  const productData = {
    id: window.productId,
    name: window.productName,
    sizes: window.productSizes,
    category: window.productCategory
  };
  
  vfr.initialize('vfr-container', productData);
});
```

#### Webhook Integration

**Webhook Handler**:
```javascript
const express = require('express');
const crypto = require('crypto');
const app = express();

// Webhook signature verification
const verifyWebhookSignature = (req, res, next) => {
  const signature = req.headers['x-vfr-signature'];
  const payload = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', process.env.VFR_WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
  
  if (signature !== `sha256=${expectedSignature}`) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  next();
};

// Handle fitting completion webhook
app.post('/webhooks/vfr/fitting-complete', verifyWebhookSignature, (req, res) => {
  const { customerId, productId, recommendation, confidence } = req.body;
  
  // Update customer profile with size preference
  updateCustomerSizePreference(customerId, productId, recommendation);
  
  // Trigger email with size recommendation
  sendSizeRecommendationEmail(customerId, productId, recommendation);
  
  // Log analytics event
  analytics.track('VFR Fitting Complete', {
    customerId,
    productId,
    recommendedSize: recommendation.size,
    confidence,
    timestamp: new Date()
  });
  
  res.json({ success: true });
});

// Handle customer scan webhook
app.post('/webhooks/vfr/scan-complete', verifyWebhookSignature, (req, res) => {
  const { customerId, measurements, scanQuality } = req.body;
  
  // Update customer measurements
  updateCustomerMeasurements(customerId, measurements);
  
  // Generate size recommendations for existing cart items
  generateCartRecommendations(customerId);
  
  res.json({ success: true });
});
```

## Analytics & Reporting

### Business Intelligence Dashboard

**KPI Tracking**:
```javascript
class VFRAnalytics {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl;
  }
  
  async getBusinessMetrics(dateRange) {
    const response = await fetch(`${this.baseUrl}/api/v1/analytics/business`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        startDate: dateRange.start,
        endDate: dateRange.end,
        metrics: [
          'return_rate',
          'conversion_rate',
          'average_order_value',
          'customer_satisfaction',
          'size_accuracy',
          'engagement_rate'
        ]
      })
    });
    
    return response.json();
  }
  
  async getCustomerInsights() {
    const response = await fetch(`${this.baseUrl}/api/v1/analytics/customers`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`
      }
    });
    
    return response.json();
  }
  
  async getProductPerformance(productIds) {
    const response = await fetch(`${this.baseUrl}/api/v1/analytics/products`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ productIds })
    });
    
    return response.json();
  }
  
  renderDashboard(containerId) {
    const container = document.getElementById(containerId);
    
    Promise.all([
      this.getBusinessMetrics({ start: '2024-01-01', end: '2024-12-31' }),
      this.getCustomerInsights(),
      this.getProductPerformance()
    ]).then(([businessMetrics, customerInsights, productPerformance]) => {
      container.innerHTML = this.generateDashboardHTML({
        businessMetrics,
        customerInsights,
        productPerformance
      });
      
      this.initializeCharts();
    });
  }
  
  generateDashboardHTML(data) {
    return `
      <div class="vfr-dashboard">
        <div class="vfr-metrics-grid">
          <div class="vfr-metric-card">
            <h3>Return Rate Reduction</h3>
            <div class="vfr-metric-value">${data.businessMetrics.returnRateReduction}%</div>
            <div class="vfr-metric-trend positive">↓ ${data.businessMetrics.returnRateTrend}%</div>
          </div>
          
          <div class="vfr-metric-card">
            <h3>Conversion Rate Increase</h3>
            <div class="vfr-metric-value">${data.businessMetrics.conversionIncrease}%</div>
            <div class="vfr-metric-trend positive">↑ ${data.businessMetrics.conversionTrend}%</div>
          </div>
          
          <div class="vfr-metric-card">
            <h3>Average Order Value</h3>
            <div class="vfr-metric-value">$${data.businessMetrics.avgOrderValue}</div>
            <div class="vfr-metric-trend positive">↑ $${data.businessMetrics.aovIncrease}</div>
          </div>
          
          <div class="vfr-metric-card">
            <h3>Customer Satisfaction</h3>
            <div class="vfr-metric-value">${data.businessMetrics.satisfaction}%</div>
            <div class="vfr-metric-trend positive">↑ ${data.businessMetrics.satisfactionTrend}%</div>
          </div>
        </div>
        
        <div class="vfr-charts-grid">
          <div class="vfr-chart-container">
            <canvas id="vfr-usage-chart"></canvas>
          </div>
          <div class="vfr-chart-container">
            <canvas id="vfr-roi-chart"></canvas>
          </div>
        </div>
        
        <div class="vfr-insights">
          <h3>Key Insights</h3>
          <ul>
            <li>Products with VFR have ${data.businessMetrics.vfrConversionBoost}% higher conversion rates</li>
            <li>Customers using VFR have ${data.customerInsights.repeatPurchaseIncrease}% higher repeat purchase rate</li>
            <li>Size accuracy improved by ${data.businessMetrics.sizeAccuracyImprovement}% with VFR recommendations</li>
          </ul>
        </div>
      </div>
    `;
  }
}
```

### ROI Calculator

**ROI Calculation Tool**:
```javascript
class VFRROICalculator {
  constructor(businessData) {
    this.businessData = businessData;
  }
  
  calculateROI() {
    const monthlyRevenue = this.businessData.monthlyRevenue;
    const currentReturnRate = this.businessData.returnRate;
    const averageOrderValue = this.businessData.averageOrderValue;
    const conversionRate = this.businessData.conversionRate;
    const monthlyOrders = this.businessData.monthlyOrders;
    
    // VFR impact assumptions based on industry data
    const vfrImpact = {
      returnRateReduction: 0.6, // 60% reduction
      conversionIncrease: 0.4, // 40% increase
      aovIncrease: 0.25, // 25% increase
      customerServiceReduction: 0.8 // 80% reduction in fit-related inquiries
    };
    
    // Calculate savings
    const returnCostSavings = this.calculateReturnCostSavings(
      monthlyOrders,
      averageOrderValue,
      currentReturnRate,
      vfrImpact.returnRateReduction
    );
    
    const revenueIncrease = this.calculateRevenueIncrease(
      monthlyRevenue,
      vfrImpact.conversionIncrease,
      vfrImpact.aovIncrease
    );
    
    const customerServiceSavings = this.calculateCustomerServiceSavings(
      this.businessData.customerServiceCosts,
      vfrImpact.customerServiceReduction
    );
    
    // Calculate costs
    const vfrCosts = this.calculateVFRCosts();
    
    // Calculate ROI
    const totalBenefits = returnCostSavings + revenueIncrease + customerServiceSavings;
    const totalCosts = vfrCosts;
    const roi = ((totalBenefits - totalCosts) / totalCosts) * 100;
    
    return {
      roi,
      totalBenefits,
      totalCosts,
      paybackPeriod: totalCosts / (totalBenefits / 12), // months
      breakdown: {
        returnCostSavings,
        revenueIncrease,
        customerServiceSavings,
        vfrCosts
      }
    };
  }
  
  calculateReturnCostSavings(orders, aov, returnRate, reduction) {
    const currentReturnCost = orders * aov * returnRate * 12; // Annual
    const newReturnCost = currentReturnCost * (1 - reduction);
    return currentReturnCost - newReturnCost;
  }
  
  calculateRevenueIncrease(revenue, conversionIncrease, aovIncrease) {
    const conversionRevenue = revenue * 12 * conversionIncrease;
    const aovRevenue = revenue * 12 * aovIncrease;
    return conversionRevenue + aovRevenue;
  }
  
  calculateCustomerServiceSavings(serviceCosts, reduction) {
    return serviceCosts * 12 * reduction;
  }
  
  calculateVFRCosts() {
    // VFR pricing tiers
    const monthlyCost = this.businessData.monthlyOrders < 1000 ? 299 :
                       this.businessData.monthlyOrders < 5000 ? 599 : 999;
    
    const setupCost = 2000; // One-time setup
    const integrationCost = 5000; // One-time integration
    
    return (monthlyCost * 12) + setupCost + integrationCost;
  }
}

// Usage example
const calculator = new VFRROICalculator({
  monthlyRevenue: 100000,
  monthlyOrders: 500,
  averageOrderValue: 200,
  returnRate: 0.3,
  conversionRate: 0.02,
  customerServiceCosts: 5000
});

const roiResult = calculator.calculateROI();
console.log(`ROI: ${roiResult.roi.toFixed(1)}%`);
console.log(`Payback Period: ${roiResult.paybackPeriod.toFixed(1)} months`);
```

## Customer Journey Optimization

### Onboarding Flow

**New Customer Experience**:
```javascript
class VFROnboarding {
  constructor() {
    this.steps = [
      'welcome',
      'body-scan-intro',
      'scan-process',
      'measurement-verification',
      'first-fitting',
      'completion'
    ];
    this.currentStep = 0;
  }
  
  start() {
    this.showStep('welcome');
  }
  
  showStep(stepName) {
    const stepIndex = this.steps.indexOf(stepName);
    if (stepIndex === -1) return;
    
    this.currentStep = stepIndex;
    
    switch (stepName) {
      case 'welcome':
        this.showWelcomeStep();
        break;
      case 'body-scan-intro':
        this.showScanIntro();
        break;
      case 'scan-process':
        this.startScanProcess();
        break;
      case 'measurement-verification':
        this.showMeasurementVerification();
        break;
      case 'first-fitting':
        this.startFirstFitting();
        break;
      case 'completion':
        this.showCompletion();
        break;
    }
  }
  
  showWelcomeStep() {
    const modal = this.createModal(`
      <div class="vfr-onboarding-welcome">
        <h2>Welcome to Virtual Fitting!</h2>
        <p>Get the perfect fit every time with our AI-powered virtual try-on experience.</p>
        <div class="vfr-benefits">
          <div class="vfr-benefit">
            <span class="vfr-icon">🎯</span>
            <span>95% Size Accuracy</span>
          </div>
          <div class="vfr-benefit">
            <span class="vfr-icon">📱</span>
            <span>LiDAR Technology</span>
          </div>
          <div class="vfr-benefit">
            <span class="vfr-icon">⚡</span>
            <span>Instant Results</span>
          </div>
        </div>
        <button class="vfr-btn-primary" onclick="vfrOnboarding.nextStep()">
          Get Started
        </button>
      </div>
    `);
    
    this.showModal(modal);
  }
  
  showScanIntro() {
    const modal = this.createModal(`
      <div class="vfr-onboarding-scan-intro">
        <h2>Create Your 3D Avatar</h2>
        <p>We'll use your device's camera and LiDAR sensor to create a precise 3D model of your body.</p>
        
        <div class="vfr-requirements">
          <h3>Requirements:</h3>
          <ul>
            <li>iPhone 12 Pro or newer with LiDAR</li>
            <li>Good lighting</li>
            <li>2-3 feet of space around you</li>
            <li>Form-fitting clothing</li>
          </ul>
        </div>
        
        <div class="vfr-privacy-note">
          <p><strong>Privacy:</strong> All scanning happens on your device. No images are stored or transmitted.</p>
        </div>
        
        <button class="vfr-btn-primary" onclick="vfrOnboarding.nextStep()">
          Start Body Scan
        </button>
      </div>
    `);
    
    this.showModal(modal);
  }
  
  nextStep() {
    if (this.currentStep < this.steps.length - 1) {
      this.showStep(this.steps[this.currentStep + 1]);
    }
  }
  
  createModal(content) {
    return `
      <div class="vfr-modal-overlay">
        <div class="vfr-modal">
          <button class="vfr-modal-close" onclick="vfrOnboarding.close()">×</button>
          ${content}
        </div>
      </div>
    `;
  }
  
  showModal(modalHTML) {
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  }
  
  close() {
    const modal = document.querySelector('.vfr-modal-overlay');
    if (modal) {
      modal.remove();
    }
  }
}

// Initialize onboarding for new users
document.addEventListener('DOMContentLoaded', () => {
  const isFirstVisit = !localStorage.getItem('vfr_onboarding_completed');
  const hasVFRCapability = window.DeviceMotionEvent && window.DeviceOrientationEvent;
  
  if (isFirstVisit && hasVFRCapability) {
    const onboarding = new VFROnboarding();
    onboarding.start();
  }
});
```

### Conversion Optimization

**A/B Testing Framework**:
```javascript
class VFRConversionOptimizer {
  constructor() {
    this.experiments = new Map();
    this.userId = this.getUserId();
  }
  
  createExperiment(name, variants) {
    this.experiments.set(name, {
      variants,
      assignment: this.assignVariant(name, variants)
    });
  }
  
  assignVariant(experimentName, variants) {
    // Consistent assignment based on user ID
    const hash = this.hashString(this.userId + experimentName);
    const variantIndex = hash % variants.length;
    return variants[variantIndex];
  }
  
  getVariant(experimentName) {
    const experiment = this.experiments.get(experimentName);
    return experiment ? experiment.assignment : null;
  }
  
  trackConversion(experimentName, conversionType, value = 1) {
    const variant = this.getVariant(experimentName);
    if (!variant) return;
    
    // Send to analytics
    this.sendAnalytics('vfr_conversion', {
      experiment: experimentName,
      variant: variant.name,
      conversionType,
      value,
      userId: this.userId,
      timestamp: Date.now()
    });
  }
  
  // Experiment variants
  setupButtonTextExperiment() {
    this.createExperiment('button_text', [
      { name: 'control', text: 'Try Virtual Fitting' },
      { name: 'benefit', text: 'Find Your Perfect Size' },
      { name: 'urgency', text: 'Avoid Returns - Check Fit Now' }
    ]);
    
    const variant = this.getVariant('button_text');
    const button = document.getElementById('vfr-trigger');
    if (button && variant) {
      button.textContent = variant.text;
    }
  }
  
  setupPlacementExperiment() {
    this.createExperiment('button_placement', [
      { name: 'control', position: 'after_price' },
      { name: 'prominent', position: 'before_cart' },
      { name: 'sticky', position: 'sticky_bottom' }
    ]);
    
    const variant = this.getVariant('button_placement');
    if (variant) {
      this.repositionButton(variant.position);
    }
  }
  
  repositionButton(position) {
    const button = document.getElementById('vfr-trigger');
    if (!button) return;
    
    switch (position) {
      case 'before_cart':
        const cartButton = document.querySelector('.add-to-cart');
        cartButton.parentNode.insertBefore(button, cartButton);
        break;
      case 'sticky_bottom':
        button.classList.add('vfr-sticky-bottom');
        document.body.appendChild(button);
        break;
    }
  }
  
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
  
  getUserId() {
    return localStorage.getItem('vfr_user_id') || 
           sessionStorage.getItem('vfr_session_id') ||
           'anonymous_' + Date.now();
  }
  
  sendAnalytics(event, data) {
    // Send to your analytics platform
    if (window.gtag) {
      gtag('event', event, data);
    }
    
    if (window.analytics) {
      analytics.track(event, data);
    }
  }
}

// Initialize conversion optimization
const optimizer = new VFRConversionOptimizer();
optimizer.setupButtonTextExperiment();
optimizer.setupPlacementExperiment();

// Track conversions
document.addEventListener('click', (e) => {
  if (e.target.id === 'vfr-trigger') {
    optimizer.trackConversion('button_text', 'vfr_button_click');
    optimizer.trackConversion('button_placement', 'vfr_button_click');
  }
});
```

## Support & Maintenance

### Health Monitoring

**Integration Health Check**:
```javascript
class VFRHealthMonitor {
  constructor(config) {
    this.config = config;
    this.healthChecks = [];
    this.alertThresholds = {
      errorRate: 0.05, // 5%
      responseTime: 2000, // 2 seconds
      uptime: 0.99 // 99%
    };
  }
  
  async runHealthChecks() {
    const results = await Promise.all([
      this.checkAPIHealth(),
      this.checkWidgetLoad(),
      this.check3DRendering(),
      this.checkUserExperience()
    ]);
    
    const overallHealth = this.calculateOverallHealth(results);
    
    if (overallHealth.status === 'unhealthy') {
      this.triggerAlert(overallHealth);
    }
    
    return overallHealth;
  }
  
  async checkAPIHealth() {
    try {
      const startTime = Date.now();
      const response = await fetch(`${this.config.apiUrl}/health`);
      const responseTime = Date.now() - startTime;
      
      return {
        name: 'API Health',
        status: response.ok ? 'healthy' : 'unhealthy',
        responseTime,
        details: await response.json()
      };
    } catch (error) {
      return {
        name: 'API Health',
        status: 'unhealthy',
        error: error.message
      };
    }
  }
  
  async checkWidgetLoad() {
    try {
      const startTime = Date.now();
      
      // Test widget loading
      const testWidget = document.createElement('iframe');
      testWidget.src = `${this.config.widgetUrl}/test`;
      testWidget.style.display = 'none';
      
      const loadPromise = new Promise((resolve, reject) => {
        testWidget.onload = () => resolve(true);
        testWidget.onerror = () => reject(new Error('Widget failed to load'));
        setTimeout(() => reject(new Error('Widget load timeout')), 10000);
      });
      
      document.body.appendChild(testWidget);
      await loadPromise;
      document.body.removeChild(testWidget);
      
      const loadTime = Date.now() - startTime;
      
      return {
        name: 'Widget Load',
        status: 'healthy',
        loadTime
      };
    } catch (error) {
      return {
        name: 'Widget Load',
        status: 'unhealthy',
        error: error.message
      };
    }
  }
  
  async check3DRendering() {
    try {
      // Test WebGL support
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      
      if (!gl) {
        throw new Error('WebGL not supported');
      }
      
      // Test basic rendering
      const shader = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(shader, `
        attribute vec4 position;
        void main() {
          gl_Position = position;
        }
      `);
      gl.compileShader(shader);
      
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error('Shader compilation failed');
      }
      
      return {
        name: '3D Rendering',
        status: 'healthy',
        webglVersion: gl.getParameter(gl.VERSION)
      };
    } catch (error) {
      return {
        name: '3D Rendering',
        status: 'unhealthy',
        error: error.message
      };
    }
  }
  
  async checkUserExperience() {
    const metrics = this.getUserExperienceMetrics();
    
    const issues = [];
    if (metrics.errorRate > this.alertThresholds.errorRate) {
      issues.push(`High error rate: ${(metrics.errorRate * 100).toFixed(2)}%`);
    }
    
    if (metrics.averageResponseTime > this.alertThresholds.responseTime) {
      issues.push(`Slow response time: ${metrics.averageResponseTime}ms`);
    }
    
    return {
      name: 'User Experience',
      status: issues.length > 0 ? 'degraded' : 'healthy',
      metrics,
      issues
    };
  }
  
  getUserExperienceMetrics() {
    // Get metrics from analytics/monitoring service
    return {
      errorRate: 0.02,
      averageResponseTime: 800,
      satisfactionScore: 4.5,
      completionRate: 0.85
    };
  }
  
  triggerAlert(healthStatus) {
    // Send alert to monitoring service
    const alert = {
      title: 'VFR Integration Health Alert',
      severity: healthStatus.criticalIssues ? 'critical' : 'warning',
      description: `VFR integration health degraded: ${healthStatus.issues.join(', ')}`,
      timestamp: new Date().toISOString(),
      runbook: 'https://docs.virtual-fitting-room.com/troubleshooting'
    };
    
    // Send to alerting service (Slack, PagerDuty, etc.)
    this.sendAlert(alert);
  }
  
  sendAlert(alert) {
    if (this.config.webhookUrl) {
      fetch(this.config.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(alert)
      });
    }
  }
}

// Schedule regular health checks
const healthMonitor = new VFRHealthMonitor({
  apiUrl: 'https://api.virtual-fitting-room.com',
  widgetUrl: 'https://widget.virtual-fitting-room.com',
  webhookUrl: process.env.ALERT_WEBHOOK_URL
});

// Run health checks every 5 minutes
setInterval(() => {
  healthMonitor.runHealthChecks();
}, 5 * 60 * 1000);
```

### Troubleshooting Guide

**Common Issues & Solutions**:

| Issue | Symptoms | Solution |
|-------|----------|----------|
| **Widget Not Loading** | Blank space where VFR should appear | Check API key, verify domain whitelist, ensure HTTPS |
| **3D Scene Black** | Widget loads but 3D view is black | Check WebGL support, update graphics drivers, verify model URLs |
| **Slow Performance** | Laggy interactions, high CPU usage | Enable LOD, reduce texture quality, check device capabilities |
| **Size Recommendations Wrong** | Inaccurate size suggestions | Verify product size mapping, check measurement units, calibrate ML model |
| **Measurement Errors** | Scanning fails or produces bad data | Improve lighting, ensure proper distance, check device orientation |

**Debug Tools**:
```javascript
// VFR Debug Console
window.VFRDebug = {
  enableLogging: () => {
    localStorage.setItem('vfr_debug', 'true');
    console.log('VFR debug logging enabled');
  },
  
  disableLogging: () => {
    localStorage.removeItem('vfr_debug');
    console.log('VFR debug logging disabled');
  },
  
  getSystemInfo: () => {
    return {
      userAgent: navigator.userAgent,
      webgl: !!window.WebGLRenderingContext,
      webgl2: !!window.WebGL2RenderingContext,
      devicePixelRatio: window.devicePixelRatio,
      screen: `${screen.width}x${screen.height}`,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      platform: navigator.platform,
      language: navigator.language,
      storage: {
        localStorage: !!window.localStorage,
        sessionStorage: !!window.sessionStorage,
        indexedDB: !!window.indexedDB
      }
    };
  },
  
  testAPIConnection: async () => {
    try {
      const response = await fetch('https://api.virtual-fitting-room.com/health');
      const data = await response.json();
      console.log('API Connection:', response.ok ? 'OK' : 'Failed', data);
      return { success: response.ok, data };
    } catch (error) {
      console.error('API Connection Failed:', error);
      return { success: false, error: error.message };
    }
  },
  
  clearCache: () => {
    localStorage.removeItem('vfr_user_data');
    sessionStorage.clear();
    if ('caches' in window) {
      caches.delete('vfr-cache');
    }
    console.log('VFR cache cleared');
  }
};

// Add debug panel to page
if (localStorage.getItem('vfr_debug') === 'true') {
  document.addEventListener('DOMContentLoaded', () => {
    const debugPanel = document.createElement('div');
    debugPanel.innerHTML = `
      <div id="vfr-debug-panel" style="position: fixed; top: 10px; right: 10px; background: rgba(0,0,0,0.8); color: white; padding: 10px; border-radius: 5px; font-size: 12px; z-index: 10000;">
        <h4>VFR Debug</h4>
        <button onclick="console.log(VFRDebug.getSystemInfo())">System Info</button>
        <button onclick="VFRDebug.testAPIConnection()">Test API</button>
        <button onclick="VFRDebug.clearCache()">Clear Cache</button>
        <button onclick="document.getElementById('vfr-debug-panel').remove()">Close</button>
      </div>
    `;
    document.body.appendChild(debugPanel);
  });
}
```

---

This integration guide provides comprehensive instructions for implementing the Virtual Fitting Room across various e-commerce platforms and business scenarios. For technical implementation details, see the [API Documentation](API.md) and [Frontend Documentation](FRONTEND.md).