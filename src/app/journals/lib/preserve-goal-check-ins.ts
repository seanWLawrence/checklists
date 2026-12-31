// Both journal save scripts call this after the existing revision check, before writing.
// The absence of goalActionIds is a legacy payload; [] is an intentional clear.
export const preserveGoalCheckIns = `
local function preserveGoalCheckIns(key, fields)
  if not fields["checkIn"] then return end
  local incoming = cjson.decode(fields["checkIn"])
  if incoming["goalActionIds"] ~= nil then return end
  local prior = redis.call("HGET", key, "checkIn")
  if not prior then return end
  local existing = cjson.decode(prior)
  if type(existing["goalActionIds"]) == "table" and #existing["goalActionIds"] > 0 then
    incoming["goalActionIds"] = existing["goalActionIds"]
    fields["checkIn"] = cjson.encode(incoming)
  end
end
`;
