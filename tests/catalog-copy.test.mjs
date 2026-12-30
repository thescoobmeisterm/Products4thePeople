import test from "node:test";
import assert from "node:assert/strict";
import { consumerCopy,catalogCustomerCopy,requiresSafetyReview } from "../src/lib/catalogCopy.ts";
import { catalogIllustrationIds } from "../src/lib/catalogIllustrations.ts";
test("customer copy covers all 38 original product IDs without generic duplication",()=>{
 assert.equal(Object.keys(catalogCustomerCopy).length,38);
 for(const id of catalogIllustrationIds) assert.ok(catalogCustomerCopy[id],id);
 assert.equal(new Set(Object.values(catalogCustomerCopy)).size,38);
 assert.match(consumerCopy({id:"ceramic-wax-spray",name:"Ceramic Wax Spray"}),/vehicle paint/);
 assert.match(consumerCopy({id:"dog-water-bottle",name:"Dog Water Bottle"}),/walks/);
});
test("unapproved research copy never overrides conservative product copy",()=>{
 assert.doesNotMatch(consumerCopy({id:"led-face-mask",name:"LED Face Mask",customerDescription:"unverified cure"}),/cure/);
 assert.equal(consumerCopy({id:"led-face-mask",name:"LED Face Mask",customerDescription:"Owner reviewed specification",publicDetailsApproved:true}),"Owner reviewed specification");
 assert.doesNotMatch(consumerCopy({id:"ceramic-wax-spray",name:"Changed product"}),/vehicle paint/);
});
test("higher-risk mouth tape held until safety review",()=>{
 assert.equal(requiresSafetyReview({id:"mouth-tape-sleep-strips",name:"Mouth Tape Sleep Strips"}),true);
 assert.equal(requiresSafetyReview({id:"another-id",name:"Mouth Tape Sleep Strips"}),true);
 assert.equal(requiresSafetyReview({id:"mouth-tape-sleep-strips",safetyReviewApproved:true}),false);
 assert.equal(requiresSafetyReview({id:"dog-water-bottle",name:"Dog Water Bottle"}),false);
});
