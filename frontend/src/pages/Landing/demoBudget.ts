const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL", maximumFractionDigits: 0,
});

export const formatDemoCurrency = (amount: number) => currency.format(amount);

const limit = 2500;
const spent = 1660;

export const demoBudget = {
  limit,
  spent,
  remaining: limit - spent,
  percentUsed: Math.round(spent / limit * 100),
};
