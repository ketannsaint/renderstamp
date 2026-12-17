// Example: API_KEY=... go run go-render.go
package main
import ("bytes"; "encoding/json"; "fmt"; "net/http"; "os"; "time")
func main() { data,_:=json.Marshal(map[string]any{"template_id":"invoice-modern","data":map[string]any{"invoice_number":"INV-123"}}); client:=http.Client{Timeout:30*time.Second}; request,_:=http.NewRequest(http.MethodPost,"https://renderstamp.com/v1/render",bytes.NewReader(data));request.Header.Set("Authorization","Bearer "+os.Getenv("API_KEY"));request.Header.Set("Content-Type","application/json");response,err:=client.Do(request);if err!=nil{panic(err)};defer response.Body.Close();var result any;if err=json.NewDecoder(response.Body).Decode(&result);err!=nil{panic(err)};fmt.Printf("HTTP %d: %+v\n",response.StatusCode,result)}
