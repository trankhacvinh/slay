# Act Transition Debug Guide

## Vấn đề hiện tại:
Act transition screen hiển thị overlay nhưng không có nội dung.

## Nguyên nhân có thể:

### 1. CSS/Z-index Issues
- Overlay có thể che khuất nội dung
- Z-index không đúng
- Background opacity quá cao

### 2. Vue Reactivity Issues  
- Functions không được bind đúng
- Store state không update
- Template không render

### 3. Timing Issues
- Screen hiển thị quá nhanh
- Animation conflicts
- State changes too fast

## Đã sửa:

### ✅ Enhanced HTML Structure:
```html
<div v-if="store.gameState === 'ACT_TRANSITION'" class="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
    <div class="act-transition-container bg-gray-900 rounded-2xl p-8 border-2 border-yellow-500 shadow-2xl max-w-2xl w-full mx-4">
        <!-- Content with proper styling -->
    </div>
</div>
```

### ✅ Fixed CSS:
- Added `fixed inset-0` for proper overlay
- Added `z-50` for proper layering
- Added `bg-gray-900` background for content
- Enhanced loading animation

### ✅ Debug Functions:
- `actions.testActTransition()`: Test screen directly
- `actions.debugStore()`: Check store state
- Console logging for troubleshooting

## Testing Commands:

### Test Act Transition Screen:
```javascript
// Test transition screen directly
actions.testActTransition();

// Check if functions work
console.log('Act Name:', actions.getCurrentActName());
console.log('Act Description:', actions.getCurrentActDescription());

// Debug store state
actions.debugStore();
```

### Test Full Flow:
```javascript
// Start from Act 1
store.currentAct = 1;
store.gameState = 'MAP';

// Simulate boss defeat
mapManager.proceedToNextAct();

// Should show ACT_TRANSITION screen for 3 seconds
```

### Manual Testing:
```javascript
// Force show transition
store.gameState = 'ACT_TRANSITION';
store.currentAct = 2;

// Check if visible
document.querySelector('[v-if="store.gameState === \'ACT_TRANSITION\'"]');
```

## Expected Behavior:

1. **Overlay appears**: Black semi-transparent background
2. **Content shows**: Yellow "ACT X" title, act name, description
3. **Rewards display**: List of progression rewards
4. **Loading bar**: Animated progress bar
5. **Auto-dismiss**: After 3 seconds, goes to MAP

## Troubleshooting Steps:

### Step 1: Check Game State
```javascript
console.log('Game State:', store.gameState);
// Should be 'ACT_TRANSITION'
```

### Step 2: Check Act Data
```javascript
console.log('Current Act:', store.currentAct);
console.log('Act Name:', actions.getCurrentActName());
// Should show act number and name
```

### Step 3: Check DOM
```javascript
// Check if element exists
const element = document.querySelector('.act-transition-container');
console.log('Transition element:', element);
```

### Step 4: Check CSS
```javascript
// Check if styles are applied
const element = document.querySelector('.act-transition-container');
console.log('Element styles:', window.getComputedStyle(element));
```

### Step 5: Force Display
```javascript
// Force show for testing
store.gameState = 'ACT_TRANSITION';
store.currentAct = 2;

// Wait and check
setTimeout(() => {
    console.log('Still showing?', store.gameState);
}, 1000);
```

## Common Issues & Solutions:

### Issue 1: Overlay shows but no content
**Solution**: Check z-index and background colors
```css
.act-transition-container {
    background: #1f2937 !important;
    color: white !important;
}
```

### Issue 2: Functions return undefined
**Solution**: Check function definitions in actions
```javascript
// Verify functions exist
console.log(typeof actions.getCurrentActName); // should be 'function'
```

### Issue 3: Screen disappears too fast
**Solution**: Increase timeout or add manual dismiss
```javascript
// In mapManager.js, increase timeout
setTimeout(() => {
    generateBranchingMap();
    store.gameState = 'MAP';
    saveGame();
}, 5000); // 5 seconds instead of 3
```

### Issue 4: Vue not updating
**Solution**: Force reactivity update
```javascript
// Force Vue to update
store.gameState = 'MAP';
Vue.nextTick(() => {
    store.gameState = 'ACT_TRANSITION';
});
```

## Files Modified:
- `index.html`: Enhanced transition screen structure
- `styles.css`: Fixed animations and styling
- `js/app.js`: Added debug functions
- `act_transition_debug.md`: This debug guide

## Quick Fix Test:
```javascript
// Run this to test immediately
actions.testActTransition();
// Should show transition screen with proper content
```

Nếu vẫn không hoạt động, hãy check console errors và DOM inspector để xem element có được render không.