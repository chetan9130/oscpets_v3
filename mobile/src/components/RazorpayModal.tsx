import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, BorderRadius, Spacing, Shadows } from '../constants/theme';

export interface RazorpayModalProps {
  visible: boolean;
  amount: number;
  title?: string;
  description?: string;
  orderId?: string;
  onClose: () => void;
  onSuccess: (paymentData: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    paymentMethod: string;
  }) => void;
}

export const RazorpayModal: React.FC<RazorpayModalProps> = ({
  visible,
  amount,
  title = 'OSCPETS Marketplace',
  description = 'Online Payment',
  orderId = '',
  onClose,
  onSuccess,
}) => {
  const colors = Colors.light;
  const [activeTab, setActiveTab] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('user@okaxis');
  const [cardNumber, setCardNumber] = useState('4111 2222 3333 4444');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSimulatePayment = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess({
        razorpayOrderId: orderId || 'order_mobile_' + Date.now(),
        razorpayPaymentId: 'pay_mobile_' + Date.now(),
        razorpaySignature: 'mock_sig_mobile_' + Date.now(),
        paymentMethod: activeTab,
      });
      onClose();
    }, 1200);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Razorpay Brand Header */}
          <View style={styles.header}>
            <View>
              <View style={styles.testBadge}>
                <Ionicons name="flash" size={12} color="#FBBF24" />
                <Text style={styles.testBadgeText}>RAZORPAY TEST MODE</Text>
              </View>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.headerSubtitle}>{description}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Amount Box */}
          <View style={styles.amountBox}>
            <View>
              <Text style={styles.amountLabel}>Total Amount to Pay</Text>
              <Text style={styles.amountValue}>₹{amount.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.secureBadge}>
              <Ionicons name="shield-checkmark" size={16} color="#16A34A" />
              <Text style={styles.secureText}>256-bit SSL</Text>
            </View>
          </View>

          {/* Payment Method Tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              onPress={() => setActiveTab('upi')}
              style={[
                styles.tabBtn,
                activeTab === 'upi' && styles.tabBtnActive,
              ]}
            >
              <Ionicons
                name="phone-portrait-outline"
                size={16}
                color={activeTab === 'upi' ? '#2563EB' : '#64748B'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'upi' && styles.tabTextActive,
                ]}
              >
                UPI / QR
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('card')}
              style={[
                styles.tabBtn,
                activeTab === 'card' && styles.tabBtnActive,
              ]}
            >
              <Ionicons
                name="card-outline"
                size={16}
                color={activeTab === 'card' ? '#2563EB' : '#64748B'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'card' && styles.tabTextActive,
                ]}
              >
                Card
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('netbanking')}
              style={[
                styles.tabBtn,
                activeTab === 'netbanking' && styles.tabBtnActive,
              ]}
            >
              <Ionicons
                name="business-outline"
                size={16}
                color={activeTab === 'netbanking' ? '#2563EB' : '#64748B'}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'netbanking' && styles.tabTextActive,
                ]}
              >
                NetBanking
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Content */}
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {activeTab === 'upi' && (
              <View style={styles.tabContent}>
                <Text style={styles.inputLabel}>Enter Virtual Payment Address (VPA / UPI ID)</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="at-outline" size={18} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    value={upiId}
                    onChangeText={setUpiId}
                    placeholder="yourname@bank"
                    style={styles.textInput}
                  />
                </View>
                <View style={styles.upiQuickRow}>
                  {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map((app) => (
                    <TouchableOpacity
                      key={app}
                      onPress={() => setUpiId(`demo@${app.toLowerCase().replace(/\s/g, '')}`)}
                      style={styles.upiPill}
                    >
                      <Text style={styles.upiPillText}>{app}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {activeTab === 'card' && (
              <View style={styles.tabContent}>
                <Text style={styles.inputLabel}>Card Number</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="card" size={18} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    value={cardNumber}
                    onChangeText={setCardNumber}
                    keyboardType="numeric"
                    style={styles.textInput}
                  />
                </View>
                <View style={styles.cardRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputLabel}>Expiry Date</Text>
                    <TextInput
                      value={cardExpiry}
                      onChangeText={setCardExpiry}
                      placeholder="MM/YY"
                      style={styles.smallInput}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>CVV</Text>
                    <TextInput
                      value={cardCvv}
                      onChangeText={setCardCvv}
                      secureTextEntry
                      keyboardType="numeric"
                      maxLength={3}
                      style={styles.smallInput}
                    />
                  </View>
                </View>
              </View>
            )}

            {activeTab === 'netbanking' && (
              <View style={styles.tabContent}>
                <Text style={styles.inputLabel}>Select Popular Bank</Text>
                <View style={styles.bankGrid}>
                  {['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak'].map((b) => (
                    <TouchableOpacity
                      key={b}
                      onPress={() => setSelectedBank(b)}
                      style={[
                        styles.bankPill,
                        selectedBank === b && styles.bankPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.bankPillText,
                          selectedBank === b && styles.bankPillTextActive,
                        ]}
                      >
                        {b}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Pay Button */}
          <View style={styles.footer}>
            <TouchableOpacity
              onPress={handleSimulatePayment}
              disabled={isProcessing}
              style={styles.payBtn}
            >
              {isProcessing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.payBtnText}>
                  Pay ₹{amount.toLocaleString('en-IN')}
                </Text>
              )}
            </TouchableOpacity>
            <Text style={styles.footerNote}>
              🔒 Secure Test Payment • Razorpay Certified Gateway
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#0C2340',
    padding: Spacing.four,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  testBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 4,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  testBadgeText: {
    color: '#FBBF24',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    margin: Spacing.four,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  amountValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  secureText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.four,
    gap: 8,
    marginBottom: Spacing.two,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  tabBtnActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: Spacing.four,
    maxHeight: 180,
  },
  tabContent: {
    paddingVertical: Spacing.one,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    height: 42,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  upiQuickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  upiPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  upiPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  cardRow: {
    flexDirection: 'row',
  },
  smallInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  bankGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bankPill: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  bankPillActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  bankPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  bankPillTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  footer: {
    padding: Spacing.four,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  payBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 10,
  },
});
