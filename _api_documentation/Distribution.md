# Get Query

    ### Search Query
    [http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?search=yangon](http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?search=yangon)


    ### Search && order by
    [http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?sortBy=aidType&order=asc](http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?sortBy=aidType&order=asc)


    ### Page && Limit
    [http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?page=2&limit=5](http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions?page=2&limit=5)


# Post Query


### Description

    Creates a new aid distribution record in the database.

    ### Request Body

    | Field     | Type     | Description                         |
    |-----------|----------|-------------------------------------|
    | township  | `string` | Name of the township                |
    | aidType   | `string` | Type of aid (e.g., Food, Water)     |
    | quantity  | `number` | Quantity of aid items               |
    | date      | `string` | Date of distribution (ISO format)   |

    ### Example Request (cURL)

    ```bash

        curl -X POST http://mg0sockkwksgswsskso8w44o.194.195.90.205.sslip.io/api/distributions \
            -H "Content-Type: application/json" \
            -d '{
                "township": "Downtown",
                "aidType": "Food",
                "quantity": 100,
                "date": "2025-05-01"
        }'

    ```



# Multiple Insert


A Fastify API endpoint for importing aid distribution records in bulk.

## 📌 Endpoint

### `POST /api/distributions/import`

Bulk import aid distribution records.

---

 ### Example Request (cURL)

    curl -X POST http://localhost:3000/api/distributions/import \
    -H "Content-Type: application/json" \
    -d '{
            "records": [
            {
                "township": "Yangon",
                "aidType": "Food",
                "quantity": 100,
                "date": "2025-04-30"
            },
            {
                "township": "Mandalay",
                "aidType": "Water",
                "quantity": 200,
                "date": "2025-04-28"
            }
            ]
        }'


## 🔧 Request Body

```json
{
  "records": [
    {
        "township": "Yangon",
        "aidType": "Food",
        "quantity": 100,
        "date": "2025-04-30"
    },
    {
        "township": "Mandalay",
        "aidType": "Water",
        "quantity": 200,
        "date": "2025-04-28"
    }
  ]
}
