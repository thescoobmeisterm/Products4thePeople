/** Consumer copy drafted only from each known product's name/category.
 * Avoid promises of performance, health outcomes, dimensions, materials stronger
 * than the named item, or supplier-specific claims until the owner verifies them.
 */
export const catalogCustomerCopy: Record<string,string> = {
  "led-face-mask": "An LED face mask for an at-home self-care routine. Check the device specifications, instructions and suitability before use.",
  "heatless-curlers": "Set up waves or curls without using a heated styling tool. Choose your curling method based on your hair length and the included accessories.",
  "ice-roller": "A handheld facial roller for a cooling step in your morning or evening routine. Follow the product’s cooling and cleaning instructions.",
  "scalp-massager": "A scalp massage tool for your hair-care routine. Use gently and check the materials and recommended cleaning method.",
  "facial-cleansing-brush": "A facial cleansing brush intended for use during your skincare routine. Check the brush head, settings and cleaning instructions before using.",
  "satin-hair-wrap": "Wrap your hair at bedtime or while getting ready with this satin hair accessory. Check the available size and fastening style.",
  "led-neck-mask": "An LED neck mask for an at-home self-care routine. Review the device instructions and safety information before use.",
  "blackhead-vacuum": "A handheld pore-care device with suction. Review the settings, contraindications and skin-use instructions before purchase.",
  "eye-patches": "Eye patches intended for the under-eye area as part of a skincare routine. Check ingredients, quantity and application instructions.",
  "13-piece-makeup-brush-set": "A 13-piece makeup brush collection for applying and blending beauty products. Review the included brush types and care instructions.",
  "dog-water-bottle": "Bring water along for your dog on walks, hikes and road trips. Check the bottle’s capacity, drinking design and cleaning instructions.",
  "calming-dog-bed": "A cushioned dog bed for creating a dedicated resting space at home. Choose a size that suits your dog and check the care instructions.",
  "pet-hair-remover-roller": "A roller intended to collect loose pet hair from household surfaces. Check surface compatibility and how to empty or clean the roller.",
  "automatic-pet-feeder": "A feeder for pet meal routines. Review capacity, portion settings, power requirements and compatible food sizes before ordering.",
  "dog-seat-cover": "A car-seat cover intended to help protect seating during trips with your dog. Check the cover dimensions, fit and installation instructions.",
  "led-dog-collar": "An illuminated dog collar accessory for evening outings. Check sizing, charging or battery requirements, and visibility restrictions.",
  "lick-mat": "A textured pet mat for offering suitable spreadable foods during supervised enrichment. Check its size, material and cleaning instructions.",
  "cat-laser-toy": "A light-based cat play toy. Use under supervision, avoid directing the beam toward eyes, and follow the included safety instructions.",
  "dog-paw-cleaner": "A paw-cleaning tool for use after outdoor walks. Check the opening size and cleaning instructions based on your dog's paws.",
  "extra-large-plush-dog-bed": "A plush pet bed designed for a larger resting area. Confirm the actual dimensions and washing instructions before choosing.",
  "spin-carpet-cat-scratching-post": "A scratching and play accessory for cats. Review the base dimensions, scratching surfaces and assembly requirements.",
  "dog-training-waist-treat-bag": "Carry training rewards close at hand during walks and practice sessions. Check the fastening, pocket layout and capacity.",
  "pet-hair-shedding-comb": "A grooming comb for collecting loose pet hair. Choose a comb suited to your pet's coat and use gently around sensitive areas.",
  "cotton-rope-cat-hammock": "A hanging cat hammock for a lounging spot. Check the dimensions, mounting requirements and supported weight before installation.",
  "posture-corrector": "A wearable accessory intended for posture awareness. Check sizing and fitting instructions; it is not a substitute for medical care.",
  "resistance-bands": "Compact resistance bands for exercise routines at home or on the go. Check the included resistance levels and instructions.",
  "smart-jump-rope": "A jump rope designed for exercise routines. Review the adjustable length and supported tracking features for the exact item.",
  "mini-percussion-massage-gun": "A handheld percussion massage device for personal use. Review the available attachments, settings, safety guidance and charging instructions.",
  "mouth-tape-sleep-strips": "This listing requires a safety and suitability review before it is offered for sale.",
  "resistance-bands-with-handles": "Handled resistance bands for exercises that use controlled pulling motions. Check the resistance levels, anchors and included pieces.",
  "pet-dental-kit": "A pet dental-care kit for routine grooming. Confirm the included tools or ingredients and suitability with your veterinarian.",
  "sunset-lamp": "A decorative lamp intended to create sunset-style lighting in a room. Check color settings, power requirements and placement instructions.",
  "flame-diffuser": "A decorative diffuser with flame-style visual styling. Review the water capacity, approved liquids, power and cleaning instructions.",
  "self-wringing-mop": "A floor-cleaning mop with a self-wringing design. Confirm compatible floor types, pad replacements and care instructions.",
  "48-piece-food-storage-containers": "A 48-piece container set for kitchen organization. Check which containers and lids count toward the total, their sizes and use instructions.",
  "ceramic-wax-spray": "A spray-on automotive wax product for vehicle paint care. Confirm surface compatibility, application and removal instructions before use.",
  "microfiber-wash-mitt": "A microfiber mitt intended for washing vehicle surfaces by hand. Check sizing, fabric care and recommended washing technique.",
  "interior-cleaner-wipes": "Cleaning wipes intended for vehicle interiors. Check the label for supported materials and test as instructed in an inconspicuous area.",
};
const slug=(name:string)=>name.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
export function consumerCopy(product:{id?:string;name:string;customerDescription?:string;publicDetailsApproved?:boolean}) {
  const approved=product.publicDetailsApproved && typeof product.customerDescription==="string" ? product.customerDescription.trim() : "";
  if(approved) return approved;
  const id=product.id || "";
  if(id===slug(product.name)&&Object.hasOwn(catalogCustomerCopy,id)) return catalogCustomerCopy[id];
  return `Explore ${product.name}. Confirm the current specifications, compatibility and availability before ordering.`;
}
export function requiresSafetyReview(product:{id?:string;name?:string;safetyReviewApproved?:boolean}) {
  return (product.id==="mouth-tape-sleep-strips" || /mouth tape|mouth-tape/i.test(product.name || "")) && product.safetyReviewApproved!==true;
}
