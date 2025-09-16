import React, { useState, useEffect } from 'react';
import {
  AppProvider,
  Page,
  Layout,
  Card,
  Button,
  Text,
  Badge,
  Stack,
  ResourceList,
  ResourceItem,
  Thumbnail,
  TextStyle,
  EmptyState,
  Modal,
  Form,
  FormLayout,
  TextField,
  Select,
  Checkbox,
  ButtonGroup,
} from '@shopify/polaris';
import { Provider } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';

interface Product {
  id: string;
  title: string;
  handle: string;
  images: Array<{ url: string; alt: string }>;
  variants: Array<{
    id: string;
    title: string;
    price: string;
  }>;
  virtualFittingEnabled: boolean;
  measurements?: {
    category: string;
    sizes: Record<string, any>;
  };
}

interface FittingRoomConfig {
  enabled: boolean;
  apiKey: string;
  widgetPosition: 'product-form' | 'product-description' | 'custom';
  showMeasurementGuide: boolean;
  analytics: boolean;
}

const VirtualFittingRoomApp: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [config, setConfig] = useState<FittingRoomConfig>({
    enabled: false,
    apiKey: '',
    widgetPosition: 'product-form',
    showMeasurementGuide: true,
    analytics: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        loadProducts(),
        loadConfig(),
      ]);
    } catch (error) {
      console.error('Failed to load initial data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const fetch = authenticatedFetch(app);
      const response = await fetch('/api/products');
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const loadConfig = async () => {
    try {
      const fetch = authenticatedFetch(app);
      const response = await fetch('/api/config');
      const data = await response.json();
      setConfig(data.config || config);
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  };

  const saveConfig = async (newConfig: FittingRoomConfig) => {
    try {
      const fetch = authenticatedFetch(app);
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: newConfig }),
      });
      setConfig(newConfig);
      setShowConfigModal(false);
    } catch (error) {
      console.error('Failed to save config:', error);
    }
  };

  const enableFittingForProducts = async (productIds: string[]) => {
    try {
      const fetch = authenticatedFetch(app);
      await fetch('/api/products/enable-fitting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds }),
      });
      await loadProducts();
      setSelectedProducts([]);
    } catch (error) {
      console.error('Failed to enable fitting for products:', error);
    }
  };

  const disableFittingForProduct = async (productId: string) => {
    try {
      const fetch = authenticatedFetch(app);
      await fetch(`/api/products/${productId}/disable-fitting`, {
        method: 'POST',
      });
      await loadProducts();
    } catch (error) {
      console.error('Failed to disable fitting for product:', error);
    }
  };

  const renderProduct = (product: Product) => (
    <ResourceItem
      id={product.id}
      media={
        <Thumbnail
          source={product.images[0]?.url || ''}
          alt={product.images[0]?.alt || product.title}
        />
      }
      accessibilityLabel={`Product ${product.title}`}
      onClick={() => {
        setSelectedProduct(product);
        setShowProductModal(true);
      }}
    >
      <Stack>
        <Stack.Item fill>
          <Text variant="bodyMd" fontWeight="bold">
            {product.title}
          </Text>
          <Text variant="bodySm" color="subdued">
            {product.variants.length} variant{product.variants.length !== 1 ? 's' : ''}
          </Text>
        </Stack.Item>
        <Stack.Item>
          {product.virtualFittingEnabled ? (
            <Badge status="success">Virtual Fitting Enabled</Badge>
          ) : (
            <Badge>Not Configured</Badge>
          )}
        </Stack.Item>
      </Stack>
    </ResourceItem>
  );

  const configurationStatus = config.enabled ? 'success' : 'attention';
  const enabledProducts = products.filter(p => p.virtualFittingEnabled).length;

  return (
    <AppProvider i18n={{}}>
      <Page
        title="Virtual Fitting Room"
        subtitle="Reduce returns and increase customer satisfaction with 3D avatar fitting"
        primaryAction={{
          content: 'Configure Settings',
          onAction: () => setShowConfigModal(true),
        }}
        secondaryActions={[
          {
            content: 'View Analytics',
            onAction: () => console.log('Analytics clicked'),
          },
        ]}
      >
        <Layout>
          <Layout.Section oneThird>
            <Card>
              <Card.Section>
                <Stack vertical>
                  <Text variant="headingMd">Configuration Status</Text>
                  <Badge status={configurationStatus}>
                    {config.enabled ? 'Active' : 'Inactive'}
                  </Badge>
                  <Text variant="bodySm" color="subdued">
                    {config.enabled 
                      ? 'Virtual fitting room is active and ready to use'
                      : 'Configure your settings to get started'
                    }
                  </Text>
                </Stack>
              </Card.Section>
            </Card>

            <Card>
              <Card.Section>
                <Stack vertical>
                  <Text variant="headingMd">Statistics</Text>
                  <Stack distribution="equalSpacing">
                    <Stack vertical spacing="extraTight">
                      <Text variant="bodyLg" fontWeight="bold">{enabledProducts}</Text>
                      <Text variant="bodySm" color="subdued">Products Enabled</Text>
                    </Stack>
                    <Stack vertical spacing="extraTight">
                      <Text variant="bodyLg" fontWeight="bold">{products.length}</Text>
                      <Text variant="bodySm" color="subdued">Total Products</Text>
                    </Stack>
                  </Stack>
                </Stack>
              </Card.Section>
            </Card>
          </Layout.Section>

          <Layout.Section>
            <Card>
              <Card.Section>
                <Stack alignment="center">
                  <Stack.Item fill>
                    <Text variant="headingMd">Products</Text>
                  </Stack.Item>
                  <Stack.Item>
                    <ButtonGroup>
                      {selectedProducts.length > 0 && (
                        <Button
                          primary
                          onClick={() => enableFittingForProducts(selectedProducts)}
                        >
                          Enable Fitting ({selectedProducts.length})
                        </Button>
                      )}
                      <Button onClick={loadProducts}>Refresh</Button>
                    </ButtonGroup>
                  </Stack.Item>
                </Stack>
              </Card.Section>

              {products.length > 0 ? (
                <ResourceList
                  resourceName={{ singular: 'product', plural: 'products' }}
                  items={products}
                  renderItem={renderProduct}
                  selectedItems={selectedProducts}
                  onSelectionChange={setSelectedProducts}
                  selectable
                  loading={isLoading}
                />
              ) : (
                <Card.Section>
                  <EmptyState
                    heading="No products found"
                    action={{
                      content: 'Refresh Products',
                      onAction: loadProducts,
                    }}
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>Import products to enable virtual fitting room features.</p>
                  </EmptyState>
                </Card.Section>
              )}
            </Card>
          </Layout.Section>
        </Layout>

        {/* Configuration Modal */}
        <Modal
          open={showConfigModal}
          onClose={() => setShowConfigModal(false)}
          title="Virtual Fitting Room Configuration"
          primaryAction={{
            content: 'Save Configuration',
            onAction: () => saveConfig(config),
          }}
          secondaryActions={[
            {
              content: 'Cancel',
              onAction: () => setShowConfigModal(false),
            },
          ]}
        >
          <Modal.Section>
            <Form onSubmit={() => saveConfig(config)}>
              <FormLayout>
                <Checkbox
                  label="Enable Virtual Fitting Room"
                  checked={config.enabled}
                  onChange={(checked) => setConfig({ ...config, enabled: checked })}
                />

                <TextField
                  label="API Key"
                  value={config.apiKey}
                  onChange={(value) => setConfig({ ...config, apiKey: value })}
                  placeholder="Enter your Virtual Fitting Room API key"
                  type="password"
                />

                <Select
                  label="Widget Position"
                  options={[
                    { label: 'Product Form', value: 'product-form' },
                    { label: 'Product Description', value: 'product-description' },
                    { label: 'Custom Position', value: 'custom' },
                  ]}
                  value={config.widgetPosition}
                  onChange={(value) => setConfig({ 
                    ...config, 
                    widgetPosition: value as FittingRoomConfig['widgetPosition'] 
                  })}
                />

                <Checkbox
                  label="Show Measurement Guide"
                  checked={config.showMeasurementGuide}
                  onChange={(checked) => setConfig({ 
                    ...config, 
                    showMeasurementGuide: checked 
                  })}
                />

                <Checkbox
                  label="Enable Analytics"
                  checked={config.analytics}
                  onChange={(checked) => setConfig({ ...config, analytics: checked })}
                />
              </FormLayout>
            </Form>
          </Modal.Section>
        </Modal>

        {/* Product Details Modal */}
        <Modal
          open={showProductModal}
          onClose={() => setShowProductModal(false)}
          title={selectedProduct?.title || 'Product Details'}
          primaryAction={
            selectedProduct?.virtualFittingEnabled
              ? {
                  content: 'Disable Virtual Fitting',
                  destructive: true,
                  onAction: () => {
                    if (selectedProduct) {
                      disableFittingForProduct(selectedProduct.id);
                      setShowProductModal(false);
                    }
                  },
                }
              : {
                  content: 'Enable Virtual Fitting',
                  onAction: () => {
                    if (selectedProduct) {
                      enableFittingForProducts([selectedProduct.id]);
                      setShowProductModal(false);
                    }
                  },
                }
          }
          secondaryActions={[
            {
              content: 'Close',
              onAction: () => setShowProductModal(false),
            },
          ]}
        >
          <Modal.Section>
            {selectedProduct && (
              <Stack vertical>
                <Stack>
                  <Thumbnail
                    source={selectedProduct.images[0]?.url || ''}
                    alt={selectedProduct.title}
                    size="large"
                  />
                  <Stack vertical fill>
                    <Text variant="headingMd">{selectedProduct.title}</Text>
                    <Text variant="bodySm" color="subdued">
                      Handle: {selectedProduct.handle}
                    </Text>
                    <Badge 
                      status={selectedProduct.virtualFittingEnabled ? 'success' : 'info'}
                    >
                      {selectedProduct.virtualFittingEnabled 
                        ? 'Virtual Fitting Enabled' 
                        : 'Virtual Fitting Disabled'
                      }
                    </Badge>
                  </Stack>
                </Stack>

                <Text variant="headingSm">Variants ({selectedProduct.variants.length})</Text>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  <Stack vertical spacing="tight">
                    {selectedProduct.variants.map((variant) => (
                      <Stack key={variant.id} distribution="equalSpacing">
                        <Text variant="bodySm">{variant.title}</Text>
                        <Text variant="bodySm" color="subdued">
                          ${variant.price}
                        </Text>
                      </Stack>
                    ))}
                  </Stack>
                </div>
              </Stack>
            )}
          </Modal.Section>
        </Modal>
      </Page>
    </AppProvider>
  );
};

export default VirtualFittingRoomApp;