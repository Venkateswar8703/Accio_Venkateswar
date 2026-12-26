#import <Vision/Vision.h>
#import <PDFKit/PDFKit.h>
int main(int n,char**a){for(int i=1;i<n;i++)@autoreleasepool{
 NSString *path=@(a[i]);NSURL*u=[NSURL fileURLWithPath:path];
 VNImageRequestHandler*h;
 if([path hasSuffix:@"pdf"]){PDFPage*p=[[[PDFDocument alloc]initWithURL:u]pageAtIndex:0];NSImage*img=[p thumbnailOfSize:NSMakeSize(1800,2400) forBox:kPDFDisplayBoxMediaBox];h=[[VNImageRequestHandler alloc]initWithData:img.TIFFRepresentation options:@{}];}
 else h=[[VNImageRequestHandler alloc]initWithURL:u options:@{}];
 VNRecognizeTextRequest*r=[VNRecognizeTextRequest new];NSError*err=nil;
 if(![h performRequests:@[r] error:&err]){NSLog(@"%@",err);return 1;}
 NSMutableString*s=[NSMutableString new];for(VNRecognizedTextObservation*o in r.results)[s appendFormat:@"%.3f %.3f %@\n",o.boundingBox.origin.x,1-o.boundingBox.origin.y,[o topCandidates:1].firstObject.string];
 [s writeToFile:[@"work/text/" stringByAppendingString:[path stringByReplacingOccurrencesOfString:@"/" withString:@"_"]] atomically:YES encoding:NSUTF8StringEncoding error:nil];
}}
