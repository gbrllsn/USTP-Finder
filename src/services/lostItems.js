// Owner: Trix. Every function returns { data, error } (lists also return count).
import { makeItemService } from './itemsShared'

const svc = makeItemService({
  table: 'lost_items',
  locationCol: 'last_seen_location',
  dateCol: 'date_lost',
  doneStatus: 'resolved',
})

/** values: { title, description, category, last_seen_location, date_lost }. imageFile is optional. */
export const createLostItem = (values, imageFile) => svc.create(values, imageFile)

/** filters: { search, category, location, status, dateFrom, dateTo, page, pageSize } */
export const getLostItems = (filters) => svc.list(filters)

export const getLostItem = (id) => svc.getOne(id)
export const getMyLostItems = () => svc.getMine()
export const markLostResolved = (id) => svc.markDone(id)
export const deleteLostItem = (id) => svc.remove(id)
export const updateLostItem = (id, values) => svc.update(id, values)
