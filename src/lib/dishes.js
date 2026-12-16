// A unique, appetizing one-line description for every dish on the THE ITALIAN HUB
// menu. Implemented as an ordered rule list: the FIRST matching pattern wins, so
// specific dishes are listed before generic ones. Nothing here ever throws.
//
// Accuracy rules baked in:
//   • Veg dishes describe paneer / corn / soya / veggies — never meat.
//   • Non-veg dishes name chicken / mutton / egg explicitly.
//   • Half / Full / (Bone) / (Boneless) and 8" / 10" / 12" sizes share the
//     description of their base dish (same dish, different portion).

const RULES = [
  /* ------------------------------ VEG STARTERS ------------------------------ */
  [/butter chi gravy fries/i, 'Crispy fries in a rich, buttery chilli gravy'],
  [/cheese loaded fries/i, 'Golden fries buried under a molten cheese pull'],
  [/masala fry/i, 'Crispy fries tossed in a punchy house masala'],
  [/peri peri/i, 'Fries dusted with tangy, fiery peri-peri spice'],
  [/french fry/i, 'Classic golden salted fries — crisp outside, fluffy inside'],
  [/spring roll/i, 'Crispy rolls packed with crunchy stir-fried veggies'],
  [/cheese finger/i, 'Stretchy mozzarella fingers — crisp outside, gooey inside'],
  [/masala papad/i, 'Crisp papad topped with tangy onion-tomato masala'],
  [/papad/i, 'Light, crunchy roasted papad'],
  [/peanut masala/i, 'Roasted peanuts tossed with onion, tomato & lemon'],
  [/cheese chilly|cheese chilli/i, 'Cheese & chilli tossed till saucy and hot'],
  [/mushroom chilly|mushroom chilli/i, 'Juicy mushrooms tossed in a spicy chilli sauce'],
  [/baby corn chilly|baby corn chilli/i, 'Crisp baby corn in a spicy Indo-Chinese glaze'],
  [/paneer malai tikka/i, 'Creamy malai-marinated paneer, soft & mildly spiced'],
  [/paneer irani tikka/i, 'Paneer in a rich, saffron-tinted Irani marinade'],
  [/paneer hariyali tikka/i, 'Paneer in a fresh mint-coriander green marinade'],
  [/mushroom stuffed tikka/i, 'Tandoor-grilled mushrooms stuffed with spiced cheese'],
  [/mushroom tikka/i, 'Smoky tandoor-grilled mushrooms with spice'],
  [/paneer tikka/i, 'Char-grilled cottage cheese with smoky tandoor spice'],
  [/tikki/i, 'Crispy potato tikki — golden outside, soft & spiced inside'],

  /* --------------------------- NON-VEG STARTERS --------------------------- */
  [/fry chicken with bone/i, 'Crispy fried chicken on the bone, hot & crunchy'],
  [/fry chicken boneless/i, 'Boneless fried chicken — tender inside, crisp outside'],
  [/popcorn chicken/i, 'Bite-sized crispy chicken poppers, juicy inside'],
  [/chilly chicken|chilli chicken/i, 'Indo-Chinese chilli chicken, saucy & spicy'],
  [/chicken 65/i, 'Chennai-style Chicken 65 with curry leaf & chilli'],
  [/tandoori afghani|afghani/i, 'Creamy Afghani-marinated tandoori chicken, mildly spiced'],
  [/tandoori chicken/i, 'Smoky clay-oven chicken, charred & juicy'],
  [/chicken makhan malai tikka/i, 'Buttery malai chicken tikka, rich & melt-in-mouth'],
  [/chicken malai tikka/i, 'Creamy malai chicken tikka, mild & tender'],
  [/chicken irani tikka/i, 'Saffron-Irani chicken tikka, aromatic & rich'],
  [/chicken hariyali tikka/i, 'Chicken in a fresh mint-coriander green marinade'],
  [/chicken tikka/i, 'Classic tandoori chicken tikka, smoky & spiced'],
  [/boti kabab|boti kebab/i, 'Chunky mutton boti, grilled till tender'],
  [/seekh kebab|seekh kabab/i, 'Minced kebab, skewer-grilled & juicy'],
  [/chicken lollipop/i, 'Frenched chicken wings, crisp & snacky'],

  /* -------------------------------- BURGER -------------------------------- */
  [/noodle cream burger/i, 'Noodle patty with creamy mayo in a soft bun'],
  [/noodle burger/i, 'Crispy noodle patty in a toasted bun'],
  [/cream salad burger/i, 'Creamy salad patty in a soft burger bun'],
  [/regular burger/i, 'Classic veg patty burger with fresh veggies'],
  [/veggie burger/i, 'Veggie patty burger with lettuce & tangy sauces'],
  [/cheese burger/i, 'Veg patty topped with a melting cheese slice'],
  [/big chi burger/i, 'Big, juicy fried-chicken burger for hearty appetites'],
  [/tandoori chi burger/i, 'Smoky tandoori chicken patty burger'],
  [/chi kebab burger/i, 'Chicken kebab patty burger with creamy sauces'],
  [/mutton burger/i, 'Juicy minced-mutton patty burger, rich & spiced'],
  [/gsl chi burger/i, 'The Italian Hub special — loaded chicken burger'],
  [/kfc chi burger/i, 'Crispy fried-chicken burger, KFC-style'],
  [/tandoori burger/i, 'Smoky tandoori-spiced veg patty burger'],
  [/big burger/i, 'Double-size veg burger for the seriously hungry'],
  [/paneer burger/i, 'Crumb-fried paneer patty burger, crisp & juicy'],
  [/gsl veg burger/i, 'The Italian Hub special — loaded veg burger'],

  /* --------------------------------- PIZZA --------------------------------- */
  [/cheese margherita|margherita/i, 'Classic Margherita with stretchy mozzarella & tomato'],
  [/capsicum/i, 'Onion & capsicum over a cheesy tomato base'],
  [/cheese corn \d/i, 'Sweet corn & extra cheese on a crisp base'],
  [/mix veg \d/i, 'Garden veggies & cheese on a hand-tossed base'],
  [/farm house/i, 'Loaded farmhouse pizza with onion, capsicum & cheese'],
  [/achari paneer/i, 'Achari-spiced paneer on a tangy tomato base'],
  [/paneer pizza/i, 'Soft paneer cubes over melty mozzarella'],
  [/gsl veg pizza/i, 'The Italian Hub special — signature loaded veg pizza'],
  [/tandoori chi pizza/i, 'Smoky tandoori chicken on a cheesy base'],
  [/chicken kebab pizza/i, 'Chicken kebab & cheese on a crisp base'],
  [/gsl chicken pizza/i, 'The Italian Hub special — signature loaded chicken pizza'],
  [/chicken pizza/i, 'Tender chicken & mozzarella on a thin crust'],

  /* ------------------------------- SANDWICH ------------------------------- */
  [/aloo ticki sand|ticki sand/i, 'Spiced potato tikki grilled between soft bread'],
  [/cheese corn sand/i, 'Sweet corn & cheese in golden toasted bread'],
  [/paneer sandwich/i, 'Soft spiced paneer filling in grilled bread'],
  [/gsl veg sandwich/i, 'The Italian Hub special — loaded veg sandwich'],
  [/egg sandwich/i, 'Fluffy seasoned egg filling in grilled bread'],
  [/tandoori chi sand/i, 'Smoky tandoori chicken in toasted bread'],
  [/gsl chi sandwich/i, 'The Italian Hub special — loaded chicken sandwich'],
  [/chi sandwich/i, 'Shredded chicken & mayo in grilled bread'],
  [/veg sandwich/i, 'Fresh veggies & chutney in toasted bread'],

  /* --------------------------------- PASTA --------------------------------- */
  [/red sauce/i, 'Penne in a tangy tomato-basil red sauce'],
  [/white sauce/i, 'Creamy, cheesy white-sauce pasta'],
  [/mix sauce/i, 'Pasta in a rich red-and-white blended sauce'],
  [/gsl veg pasta/i, 'The Italian Hub special — cheesy loaded veg pasta'],
  [/gsl chicken pasta/i, 'The Italian Hub special — creamy chicken pasta'],
  [/chicken pasta/i, 'Pasta tossed with tender chicken & herbs'],

  /* --------------------------------- WRAPS --------------------------------- */
  [/cheese corn wrap/i, 'Sweet corn & cheese rolled in a soft roti'],
  [/paneer wrap/i, 'Spiced paneer rolled in a warm tortilla'],
  [/tandoori wrap/i, 'Smoky tandoori veg filling in a soft wrap'],
  [/gsl veg wrap/i, 'The Italian Hub special — loaded veg wrap'],
  [/kathi roll/i, 'Kolkata-style kathi roll, tangy & spiced'],
  [/egg wrap/i, 'Fluffy egg & veggies rolled in a soft wrap'],
  [/crispy chi wrap/i, 'Crispy fried chicken rolled in a soft wrap'],
  [/cheese chi wrap/i, 'Chicken & melting cheese in a warm wrap'],
  [/tandoori chi wrap/i, 'Tandoori chicken wrapped with onions & sauce'],
  [/gsl chi wrap/i, 'The Italian Hub special — loaded chicken wrap'],
  [/chi wrap/i, 'Juicy chicken & sauces in a soft wrap'],
  [/veg wrap/i, 'Crunchy veggies & chutney in a soft wrap'],

  /* -------------------------------- NOODLES -------------------------------- */
  [/veggie hakka noodle/i, 'Wok-tossed hakka noodles with crunchy veggies'],
  [/mashroom noodle|mushroom noodle/i, 'Hakka noodles tossed with mushrooms'],
  [/chilli garlic chi noodle/i, 'Bold chilli-garlic noodles with chicken'],
  [/chilli garlic noodle/i, 'Bold chilli-garlic veg noodles'],
  [/sweet corn noodle/i, 'Noodles tossed with sweet corn & veggies'],
  [/gsl chi noodle/i, 'The Italian Hub special — chicken noodles'],
  [/gsl noodle/i, 'The Italian Hub special — signature veg noodles'],
  [/chi noodle/i, 'Hakka noodles tossed with tender chicken'],

  /* ------------------------------ MANCHURIAN ------------------------------ */
  [/dry manchurian/i, 'Crispy veg balls tossed in dry Manchurian masala'],
  [/gravy manchurian/i, 'Veg Manchurian balls in a tangy, glossy gravy'],
  [/chess manchurian|cheese manchurian/i, 'Cheese-stuffed Manchurian balls in a saucy toss'],
  [/paneer manchurian/i, 'Paneer Manchurian in a spicy Indo-Chinese sauce'],
  [/gsl chi manchurian/i, 'The Italian Hub special — chicken Manchurian'],
  [/chi manchurian/i, 'Chicken Manchurian, saucy & spicy'],
  [/gsl manchurian/i, 'The Italian Hub special — signature Manchurian'],

  /* --------------------------------- SOUP --------------------------------- */
  [/chicken manchow/i, 'Spicy chicken Manchow soup with crispy noodle topping'],
  [/veg manchow/i, 'Spicy veg Manchow soup with crunchy noodles'],
  [/chicken clear/i, 'Light, clear chicken broth — warm & soothing'],
  [/veg clear/i, 'Light, clear veg broth — warm & soothing'],
  [/chicken tom yum/i, 'Thai-style chicken Tom Yum with lemongrass & lime'],
  [/veg tom yum/i, 'Thai-style veg Tom Yum, tangy & aromatic'],
  [/tomato soup/i, 'Smooth, comforting roasted-tomato soup'],

  /* ------------------------------ MOMOS & DIP ------------------------------ */
  [/veg momos/i, 'Steamed veg dumplings with spicy red chutney'],
  [/paneer momos/i, 'Steamed paneer dumplings, soft & juicy'],
  [/chicken momos/i, 'Steamed chicken dumplings with fiery chutney'],
  [/mayonnaise dip/i, 'Creamy mayonnaise dip on the side'],
  [/tandoori dip/i, 'Smoky tandoori-flavoured dip'],
  [/garlic mayo dip/i, 'Garlicky mayonnaise dip on the side'],

  /* --------------------------- CHAP & BREAKFAST --------------------------- */
  [/malai chap/i, 'Creamy malai-marinated soya chaap, grilled & juicy'],
  [/red chap/i, 'Fiery red-masala soya chaap, grilled & spicy'],
  [/hariyali chap/i, 'Mint-coriander green soya chaap, grilled & fragrant'],
  [/achari chap/i, 'Achari-spiced soya chaap, tangy & grilled'],
  [/alloo parantha|aloo parantha/i, 'Stuffed potato parantha, hot off the tawa'],
  [/alloo naan|aloo naan/i, 'Tandoori naan stuffed with spiced potato'],
  [/mix veg naan/i, 'Tandoori naan stuffed with spiced mixed veggies'],
  [/paneer naan/i, 'Tandoori naan stuffed with soft spiced paneer'],
  [/chhole bhature|chole bhature/i, 'Fluffy bhature served with tangy chhole'],

  /* ---------------------------- VEG MAIN COURSE ---------------------------- */
  [/yellow dal/i, 'Comforting yellow dal — light, homely & soothing'],
  [/dal fry/i, 'Tempered yellow dal with ghee & spices'],
  [/dal makhani/i, 'Slow-cooked black dal, buttery & creamy'],
  [/paneer bhurji/i, 'Scrambled paneer with onion-tomato masala'],
  [/kadai paneer/i, 'Paneer & peppers in a smoky kadai masala'],
  [/shahi paneer/i, 'Rich, royal cashew-tomato paneer gravy'],
  [/rara paneer/i, 'Paneer in a spicy rara masala gravy'],
  [/paneer butter masala/i, 'Silky butter-tomato paneer, mildly sweet'],
  [/paneer 2 piyaza/i, 'Paneer with double onions in a dark, rich gravy'],
  [/matar paneer/i, 'Paneer & green peas in a smooth tomato gravy'],
  [/cheese tomatto|cheese tomato/i, 'Cheesy tomato gravy — rich, creamy & tangy'],
  [/matar mushroom/i, 'Mushrooms & green peas in a spiced gravy'],
  [/mushroom masala/i, 'Mushrooms in a thick onion-tomato masala'],
  [/malai kofta/i, 'Soft koftas in a creamy malai gravy'],
  [/palak paneer/i, 'Paneer in a smooth, iron-rich spinach gravy'],
  [/palak chana/i, 'Chickpeas simmered in a hearty spinach gravy'],
  [/chana masala/i, 'Punjabi chana masala, tangy & well spiced'],
  [/^mix veg$/i, 'Seasonal garden veggies in a spiced gravy'],

  /* --------------------------- NON-VEG MAIN COURSE --------------------------- */
  [/butter chicken/i, 'Creamy butter-tomato chicken, mildly sweet & rich'],
  [/karahi chicken/i, 'Wok-cooked karahi chicken in a thick spiced gravy'],
  [/masala chicken/i, 'Home-style chicken in a punchy masala gravy'],
  [/rara chicken/i, 'Chicken in a spicy rara masala gravy'],
  [/rogan chicken/i, 'Aromatic Rogan-style chicken with Kashmiri spice'],
  [/lemon chicken rice/i, 'Zesty lemon chicken served over seasoned rice'],
  [/lemon chicken/i, 'Tangy lemon chicken in a light, fresh gravy'],
  [/punjabi chicken/i, 'Rustic Punjabi chicken on an onion-tomato base'],
  [/malai chicken/i, 'Creamy malai chicken — rich, mild & smooth'],
  [/palak chicken/i, 'Chicken simmered in a smooth spinach gravy'],

  /* ---------------------------------- FISH ---------------------------------- */
  [/fish malai tikka/i, 'Creamy malai-marinated fish tikka, rich & melt-in-mouth'],
  [/fish chilly|fish chilli/i, 'Indo-Chinese fish tossed in a spicy chilli-soy glaze'],
  [/fish amritsari/i, 'Amritsari-style ajwain-battered fish, crisp & tangy'],
  [/fish fry/i, 'Golden fried fish — crisp outside, flaky & juicy inside'],
  [/fish curry/i, 'Fish simmered in a spiced onion-tomato curry'],
  [/fish tikka/i, 'Tandoor-grilled fish tikka, smoky & lightly spiced'],

  /* ----------------------------- RICE & BIRYANI ----------------------------- */
  [/plain rice/i, 'Steamed basmati rice — light & fluffy'],
  [/jeera rice/i, 'Basmati rice tempered with roasted cumin'],
  [/veg pulao/i, 'Fragrant veg pulao with garden vegetables'],
  [/lemon rice/i, 'Zesty lemon rice with peanuts & curry leaf'],
  [/veg fried rice/i, 'Wok-fried veg rice with crunchy vegetables'],
  [/chicken fried rice/i, 'Wok-fried rice tossed with tender chicken'],
  [/veg biryani/i, 'Layered veg biryani with whole spices & aroma'],
  [/chicken biryani/i, 'Dum-style chicken biryani, rich & aromatic'],

  /* ------------------------------- ROTI & NAAN ------------------------------- */
  [/butter roti/i, 'Tawa roti brushed with fresh butter'],
  [/^roti$/i, 'Soft whole-wheat tawa roti'],
  [/lachha paratha/i, 'Flaky, layered lachha paratha'],
  [/plain naan/i, 'Soft tandoori naan, plain & warm'],
  [/butter naan/i, 'Tandoori naan brushed with butter'],
  [/garlic naan/i, 'Tandoori naan topped with garlic & coriander'],

  /* ---------------------------- SALAD & DESSERT ---------------------------- */
  [/simple salad/i, 'Basic fresh salad of onion, tomato & cucumber'],
  [/green salad/i, 'Crisp green salad — fresh & light'],
  [/peanut salad/i, 'Peanut salad with onion, tomato & lemon'],
  [/paneer salad/i, 'Fresh salad topped with soft paneer'],
  [/protein salad/i, 'Hearty, high-protein salad — filling & fresh'],
  [/chicken salad/i, 'Chilled chicken salad — light & protein-rich'],
  [/garam jamun|gulab jamun|jamun/i, 'Warm, syrupy jamun — soft & sweet'],
  [/chocolate ice cream/i, 'Rich chocolate ice cream, smooth & creamy'],
  [/vanilla ice cream/i, 'Classic creamy vanilla ice cream'],
  [/strawberry ice cream/i, 'Sweet strawberry ice cream, fruity & cool'],
  [/mango ice cream/i, 'Alphonso-style mango ice cream, lush & fruity'],
  [/tutti frutti/i, 'Colourful tutti-frutti ice cream'],
  [/butterscotch ice cream/i, 'Butterscotch ice cream with crunchy praline'],
  [/mix fruit ice cream/i, 'Mixed-fruit ice cream, creamy & fruity'],

  /* ----------------------------- SHAKES & DRINKS ----------------------------- */
  [/cold coffee/i, 'Thick, frothy cold coffee — chilled, creamy & refreshing'],
  [/shake|milkshake/i, 'Thick, creamy milkshake — chilled & indulgent'],
  [/mojito/i, 'Fizzy, minty mojito — cool & refreshing'],
  [/juice/i, 'Freshly squeezed juice — chilled & refreshing'],
];

// Appetizing one-liner for a dish. Never throws — always returns a string.
export function describe(item) {
  const name = String(item?.name || '');
  for (let i = 0; i < RULES.length; i += 1) {
    if (RULES[i][0].test(name)) return RULES[i][1];
  }
  return 'Made fresh to order — piping hot and full of flavour';
}
