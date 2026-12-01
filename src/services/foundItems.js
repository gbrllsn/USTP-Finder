// Owner: Trix. Every function returns { data, error } (lists also return count).
import { makeItemService } from './itemsShared'

const svc = makeItemService({
  table: 'found_items',
  locationCol: 'found_location',
  dateCol: 'date_found',
  doneStatus: 'returned',
})

/** values: { title, description, category, found_location, date_found }. imageFile is optional. */
export const createFoundItem = (values, imageFile) => svc.create(values, imageFile)

/** filters: { search, category, location, status, dateFrom, dateTo, page, pageSize } */
export const getFoundItems = (filters) => svc.list(filters)

export const getFoundItem = (id) => svc.getOne(id)
export const getMyFoundItems = () => svc.getMine()
export const markFoundReturned = (id) => svc.markDone(id)
export const deleteFoundItem = (id) => svc.remove(id)
export const updateFoundItem = (id, values) => svc.update(id, values)
