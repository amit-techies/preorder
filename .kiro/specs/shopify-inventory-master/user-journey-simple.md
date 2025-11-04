# Simple User Journey Flowcharts - Three Core Functionalities

## 1. Preorder Functionality User Journey

```mermaid
flowchart TD
    A[Customer visits product page] --> B{Stock level check}
    B -->|Stock ≤ threshold| C[Show preorder button]
    C --> D{Customer clicks preorder?}
    D -->|Yes| E[Display preorder form]
    D -->|No| F[Customer leaves]
    
    E --> G[Customer fills form:<br/>- Quantity<br/>- Contact info]
    G --> H[Customer selects payment type]
    H --> I{Payment type}
    
    I -->|Full payment| J[Process full payment]
    I -->|Partial payment| K[Process partial payment]
    
    J --> L{Payment successful?}
    K --> M{Payment successful?}
    
    L -->|Yes| N[Create preorder]
    L -->|No| O[Show payment error]
    M -->|Yes| N
    M -->|No| P[Show payment error]
    
    N --> Q[Send confirmation email]
    Q --> R[Preorder completed]
    
    O --> E
    P --> E
    
    style A fill:#e3f2fd
    style R fill:#e8f5e8
    style F fill:#ffebee
    style O fill:#ffebee
    style P fill:#ffebee
```

## 2. Notify Me  User Journey

```mermaid
flowchart TD
    A[Customer visits product page] --> B{Stock level check}
    B -->|Stock = 0| C[Show notify me button]
    C --> D{Customer clicks notify me?}
    D -->|Yes| E[Display signup form]
    D -->|No| F[Customer leaves]
    
    E --> G[Customer fills form:<br/>- Email address<br/>- Name optional<br/>- Phone optional]
    G --> H{Form validation}
    
    H -->|Valid| I[Add to waitlist]
    H -->|Invalid| J[Show validation error]
    
    I --> K[Send confirmation email]
    K --> L[Waitlist signup completed]
    
    L --> M[Customer waits for restock]
    M --> N{Product restocked?}
    
    N -->|Yes| O[Send back-in-stock notification]
    N -->|No| P[Continue waiting]
    
    O --> Q{Customer response}
    Q -->|Purchase| R[Customer buys product]
    Q -->|Ignore| S[Customer ignores notification]
    Q -->|Unsubscribe| T[Remove from waitlist]
    
    P --> N
    J --> E
    
    style A fill:#e3f2fd
    style L fill:#f3e5f5
    style R fill:#e8f5e8
    style F fill:#ffebee
    style J fill:#ffebee
```

## 3. Waitlist Management User Journey

```mermaid
flowchart TD
    A[Customer joins waitlist] --> B[Customer added to queue]
    B --> C[Customer receives position info]
    C --> D[Customer waits in queue]
    
    D --> E{Stock becomes available?}
    E -->|Yes| F[Check waitlist position]
    E -->|No| G[Continue waiting]
    
    F --> H{Customer's turn?}
    H -->|Yes| I[Send priority notification]
    H -->|No| J[Notify others first]
    
    I --> K{Customer responds within time limit?}
    K -->|Yes| L[Customer purchases]
    K -->|No| M[Move to next in queue]
    
    L --> N[Remove from waitlist]
    N --> O[Purchase completed]
    
    M --> P[Notify next customer]
    P --> Q{Next customer responds?}
    Q -->|Yes| R[Next customer purchases]
    Q -->|No| S[Continue down the list]
    
    J --> T[Wait for turn]
    T --> H
    G --> E
    S --> P
    
    style A fill:#e3f2fd
    style O fill:#e8f5e8
    style R fill:#e8f5e8
```

## Combined Overview: All Three Functionalities

```mermaid
flowchart TD
    Start[Customer visits product page] --> Check{Check inventory status}
    
    %% Normal Stock
    Check -->|Stock > threshold| Normal[Show regular buy button]
    Normal --> Purchase[Complete normal purchase]
    
    %% Low Stock - Preorder
    Check -->|Stock ≤ threshold & > 0| Preorder[Show preorder option]
    Preorder --> PreorderFlow[Preorder process]
    PreorderFlow --> PreorderComplete[Preorder completed]
    
    %% Out of Stock - Notify Me
    Check -->|Stock = 0| NotifyMe[Show notify me option]
    NotifyMe --> WaitlistFlow[Waitlist signup process]
    WaitlistFlow --> WaitlistComplete[Added to waitlist]
    
    %% Waitlist Management
    WaitlistComplete --> WaitlistQueue[Enter waitlist queue]
    WaitlistQueue --> WaitForStock[Wait for restock]
    WaitForStock --> StockAvailable{Stock available?}
    StockAvailable -->|Yes| NotifyCustomer[Notify customer]
    StockAvailable -->|No| KeepWaiting[Keep waiting]
    
    NotifyCustomer --> CustomerAction{Customer action}
    CustomerAction -->|Purchase| CompletePurchase[Complete purchase]
    CustomerAction -->|Skip| NextInLine[Notify next customer]
    
    KeepWaiting --> WaitForStock
    NextInLine --> NotifyCustomer
    
    %% End States
    Purchase --> End[End]
    PreorderComplete --> End
    CompletePurchase --> End
    
    style Start fill:#e3f2fd
    style End fill:#e8f5e8
    style Normal fill:#e8f5e8
    style Preorder fill:#fff3e0
    style NotifyMe fill:#f3e5f5
```

## Key Features Summary

### Preorder Functionality
- **Trigger**: Stock ≤ threshold but > 0
- **Process**: Form → Payment → Confirmation
- **Options**: Full or partial payment
- **Outcome**: Preorder created, customer waits for fulfillment

### Notify Me Functionality  
- **Trigger**: Stock = 0
- **Process**: Email signup → Confirmation → Wait
- **Notification**: Automatic when restocked
- **Outcome**: Customer gets purchase opportunity

### Waitlist Management
- **Trigger**: Customer joins waitlist
- **Process**: Queue position → Priority notification → Purchase window
- **Management**: First-come-first-served with time limits
- **Outcome**: Organized customer queue with fair access

These three functionalities work together to ensure no customer is lost regardless of inventory status, maximizing revenue opportunities throughout the product lifecycle.